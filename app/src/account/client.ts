/** Signing up, in and out, through Better Auth's own client. */

import { usernameClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import { useEffect } from "react";
import { MIN_PASSWORD } from "../../../shared/account";
import { forgetFriends, socket } from "../socket";
import { saveName } from "../storage";

const client = createAuthClient({ plugins: [usernameClient()] });

export interface Account {
  username: string;
  name: string;
  email: string;
}

/** Why something didn't work, and the field to mark if one is at fault. */
export interface Problem {
  message: string;
  field?: "email" | "username" | "password";
}

const problems: Record<string, Problem> = {
  USERNAME_IS_ALREADY_TAKEN: { message: "That username is taken. Try another one.", field: "username" },
  USERNAME_TOO_SHORT: { message: "A username needs at least 3 characters.", field: "username" },
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: { message: "That email already has an account.", field: "email" },
  INVALID_EMAIL: { message: "Check the email address.", field: "email" },
  PASSWORD_TOO_SHORT: { message: `The password needs at least ${MIN_PASSWORD} characters.`, field: "password" },
  PASSWORD_TOO_LONG: { message: "That password is too long.", field: "password" },
  INVALID_USERNAME_OR_PASSWORD: { message: "Wrong username or password." },
  INVALID_USERNAME: { message: "Wrong username or password." },
};

interface Answer {
  error: { code?: string; status: number } | null;
}

/** Nothing if it worked. */
async function attempt(request: () => Promise<Answer>): Promise<Problem | undefined> {
  try {
    const { error } = await request();
    if (!error) return;
    if (error.status === 429) return { message: "Too many tries. Wait a few seconds." };
    return problems[error.code ?? ""] ?? { message: "Something went wrong. Try again." };
  } catch {
    return { message: "Couldn’t reach the server. Try again." };
  }
}

/** The connection takes its account from the cookie as it starts, so it starts again. */
function reconnect() {
  socket.disconnect().connect();
}

async function enter(request: () => Promise<Answer>) {
  const problem = await attempt(request);
  if (!problem) reconnect();
  return problem;
}

export const signUp = (email: string, username: string, password: string) =>
  // An empty name becomes the username.
  enter(() => client.signUp.email({ email, username, password, name: "" }));

export const signIn = (username: string, password: string) =>
  enter(() => client.signIn.username({ username, password }));

/** The server drops the connection itself, and it comes back as a guest. */
export async function signOut() {
  const problem = await attempt(() => client.signOut());
  if (!problem) forgetFriends();
  return problem;
}

export const rename = (name: string) => attempt(() => client.updateUser({ name }));

// The server closes a connection whose session has ended, say from another tab.
socket.io.on("reconnect", () => client.$store.notify("$sessionSignal"));

/** Who is signed in. `loading` until the first answer. */
export function useAccount(): { loading: boolean; account?: Account } {
  const { data, isPending } = client.useSession();
  const user = data?.user;
  // Calls by link use the same name.
  useEffect(() => {
    if (user?.name) saveName(user.name);
  }, [user?.name]);
  if (!user?.username) return { loading: isPending };
  return { loading: false, account: { username: user.username, name: user.name, email: user.email } };
}
