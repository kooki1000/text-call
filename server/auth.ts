/** Accounts and who is signed in. Better Auth runs inside this server and keeps them in SQLite. */

import type { Database } from "bun:sqlite";
import { betterAuth, type BetterAuthOptions } from "better-auth";
import { APIError } from "better-auth/api";
import { getMigrations } from "better-auth/db/migration";
import { username } from "better-auth/plugins/username";
import { APP_NAME } from "../shared/app";
import { MAX_USERNAME, MIN_PASSWORD } from "../shared/account";
import { cleanName } from "../shared/protocol";

/** Where Better Auth's requests live. */
export const AUTH_PATH = "/api/auth/";

/** Set from the connection, so a phone can't claim another address to get more password guesses. */
const IP_HEADER = "x-ringtype-ip";

const LOOPBACK = ["localhost", "127.0.0.1", "[::1]"];
/** A connection from this computer itself, whatever name it asked for. */
const fromHere = (ip: string | undefined) => ip !== undefined && /^(::ffff:)?127\.|^::1$/.test(ip);

/** Who a phone's connection is signed in as. */
export interface Account {
  username: string;
  sessionId: string;
}

interface Settings {
  database: Database;
  /** Signs the session cookies. Changing it signs everyone out. */
  secret: string;
  /** The names and addresses this computer is reached by over HTTPS, besides localhost. */
  hosts: string[];
}

const inUrl = (host: string) => (host.includes(":") && !host.startsWith("[") ? `[${host}]` : host);
/** A host with or without a port. */
const anyPort = (hosts: string[]) => hosts.map(inUrl).flatMap((host) => [host, `${host}:*`]);

/** A Host header without its port, or nothing if it isn't a host at all. */
const nameOf = (host: string) => {
  try {
    return new URL(`http://${host}`).hostname;
  } catch {
    return "";
  }
};

const refuse = (message: string) => new APIError("BAD_REQUEST", { message });
const answer = (status: number, code: string, message: string) => Response.json({ code, message }, { status });

export async function createAuth({ database, secret, hosts }: Settings) {
  const httpsNames = [...LOOPBACK, ...hosts.map((host) => inUrl(host.toLowerCase()))];
  const sessionEnded = new Set<(sessionId: string) => void>();
  const userChanged = new Set<(username: string) => void>();

  const options = (protocol: "http" | "https", allowed: string[]) =>
    ({
      appName: APP_NAME,
      database,
      secret,
      // Signing in is by username. A second way would double the password guesses.
      // The other answers "is this username taken" to anyone, 100 times in 10 seconds.
      disabledPaths: ["/sign-in/email", "/is-username-available"],
      baseURL: { allowedHosts: anyPort(allowed), protocol },
      emailAndPassword: {
        enabled: true,
        minPasswordLength: MIN_PASSWORD,
        // Argon2id is built into Bun, and OWASP puts it ahead of Better Auth's own scrypt.
        password: {
          hash: (password) => Bun.password.hash(password.normalize("NFKC"), "argon2id"),
          verify: ({ password, hash }) => Bun.password.verify(password.normalize("NFKC"), hash),
        },
      },
      plugins: [
        username({
          maxUsernameLength: MAX_USERNAME,
          usernameValidator: (name) => /^[a-z0-9_]+$/i.test(name),
          // Friends add each other by it.
          immutableUsername: true,
          // No second, free-form spelling: anyone could set it to someone else's name.
          displayUsername: false,
        }),
      ],
      databaseHooks: {
        user: {
          create: {
            // The name shown in calls follows the same rules as one typed for a single call.
            before: async (user) => {
              const { username: handle } = user as { username?: string };
              if (!handle) throw refuse("A username is required");
              // Otherwise any text is kept, a "javascript:" link included.
              if (user.image) throw refuse("Accounts have no pictures");
              return { data: { ...user, name: cleanName(user.name) || handle } };
            },
          },
          update: {
            before: async (changes) => {
              if ("username" in changes && !changes.username) throw refuse("A username is required");
              if (changes.image) throw refuse("Accounts have no pictures");
              if (changes.name === undefined) return;
              const name = cleanName(changes.name);
              if (!name) throw refuse("A name is required");
              return { data: { ...changes, name } };
            },
            after: async (user) => {
              const { username: handle } = user as { username?: string };
              if (handle) for (const changed of userChanged) changed(handle);
            },
          },
        },
        session: {
          delete: {
            after: async (session) => {
              for (const ended of sessionEnded) ended(session.id);
            },
          },
        },
      },
      // Off by default outside production. Password guesses get 3 tries in 10 seconds.
      rateLimit: { enabled: true },
      advanced: {
        cookiePrefix: "ringtype",
        // Said outright, or Better Auth skips both checks when NODE_ENV is "test".
        disableCSRFCheck: false,
        disableOriginCheck: false,
        ipAddress: { ipAddressHeaders: [IP_HEADER] },
      },
    }) satisfies BetterAuthOptions;

  // One each, since only a cookie sent over HTTPS can be marked Secure.
  const overHttps = betterAuth(options("https", httpsNames));
  const overHttp = betterAuth(options("http", LOOPBACK));

  await (await getMigrations(overHttps.options)).runMigrations();

  return {
    async handle(request: Request, ip: string | undefined): Promise<Response> {
      const url = new URL(request.url);
      const secure = url.protocol === "https:";
      // Others on the Wi-Fi can read plain HTTP, so only this computer may send a password that way.
      if (!secure && !(LOOPBACK.includes(url.hostname) && fromHere(ip))) {
        return answer(403, "HTTPS_REQUIRED", "Sign-in needs HTTPS");
      }
      if (secure && !httpsNames.includes(url.hostname)) return answer(421, "UNKNOWN_HOST", "Not this server's name");
      // A browser names the page that sends a POST. Better Auth only checks it on some routes when
      // there's no cookie, so it's checked here for all of them.
      const origin = request.headers.get("Origin");
      if (request.method !== "GET" && origin && origin !== url.origin) {
        return answer(403, "INVALID_ORIGIN", "Invalid origin");
      }
      const headers = new Headers(request.headers);
      headers.delete(IP_HEADER);
      if (ip) headers.set(IP_HEADER, ip);
      const response = await (secure ? overHttps : overHttp).handler(new Request(request, { headers }));
      response.headers.set("Cache-Control", "no-store");
      return response;
    },

    /** Who a call connection's cookie belongs to. Calls work without an account, so nobody is fine. */
    async accountOf(
      { host, origin, cookie }: { host?: string; origin?: string; cookie?: string },
      secure: boolean,
    ): Promise<Account | undefined> {
      if (!host || !cookie) return;
      // A browser sends cookies with another page's WebSocket too, so only this site's own pages
      // count. A native app may send no Origin at all.
      if (origin && origin !== `${secure ? "https" : "http"}://${host}`) return;
      if (!(secure ? httpsNames : LOOPBACK).includes(nameOf(host))) return;
      try {
        const found = await (secure ? overHttps : overHttp).api.getSession({
          headers: new Headers({ host, cookie }),
          // A renewed cookie couldn't be sent back from here, so renewing is left to the page.
          query: { disableRefresh: true },
        });
        if (!found?.user.username) return;
        return { username: found.user.username, sessionId: found.session.id };
      } catch (error) {
        console.error("Couldn't check who is signed in:", error);
      }
    },

    /** Runs `listener` when someone changes their account, such as their name. */
    onUserChange(listener: (username: string) => void) {
      userChanged.add(listener);
    },

    /** Runs `listener` when a session is deleted, as signing out does. */
    onSessionEnd(listener: (sessionId: string) => void) {
      sessionEnded.add(listener);
    },
  };
}

export type Auth = Awaited<ReturnType<typeof createAuth>>;
