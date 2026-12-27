/**
 * The account this phone is signed in to. The session cookie stays in the phone's
 * own cookie store, which sends it with requests and with the call connection.
 */
import { useSyncExternalStore } from "react";
import { authMessage } from "./authMessage";
import { forgetFriends } from "./friends";
import { SERVER_ORIGIN, SERVER_URL } from "./server";
import { socket } from "./socket";
import { loadAccount, saveAccount, saveName } from "./storage";

export interface Account {
  username: string;
  /** What friends see in a call. */
  name: string;
  email: string;
}

let account = loadAccount();
/** Goes up with every change, so a slow answer can't undo a newer one. */
let version = 0;
const listeners = new Set<() => void>();

function set(next: Account | null) {
  // Calls use the account's name, until it is changed for one of them.
  if (next && next.name !== account?.name) saveName(next.name);
  if (next?.username !== account?.username) forgetFriends();
  account = next;
  version++;
  saveAccount(next);
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export const useAccount = () => useSyncExternalStore(subscribe, () => account);

/** Sends a request to the server's accounts. Throws with words to show. */
async function request(path: string, body?: object): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(`${SERVER_URL}/api/auth/${path}`, {
      method: body ? "POST" : "GET",
      // The server refuses changes that don't say where they're from.
      headers: { Origin: SERVER_ORIGIN, ...(body && { "Content-Type": "application/json" }) },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new Error("Can’t reach the server.");
  }
  const answer: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new Error(authMessage(response.status, answer));
  return answer;
}

async function session() {
  const found = (await request("get-session")) as { user: Account } | null;
  if (!found) return null;
  const { username, name, email } = found.user;
  return { username, name, email };
}

/** Asks the server who is signed in. Out of reach, the phone keeps what it knew. */
export async function refreshAccount() {
  const asked = version;
  try {
    const found = await session();
    if (asked === version) set(found);
  } catch {
    // Nothing to change until the server answers.
  }
}

/** The connection is signed in as whoever it was opened by, so it starts again. */
function reconnect() {
  socket.disconnect();
  socket.connect();
}

async function signedIn() {
  const found = await session();
  if (!found) throw new Error("The phone didn’t keep the sign-in. Try again.");
  set(found);
  reconnect();
}

export async function signUp(details: { email: string; username: string; password: string }) {
  // An empty name becomes the username.
  await request("sign-up/email", { ...details, name: "" });
  await signedIn();
}

export async function signIn(username: string, password: string) {
  await request("sign-in/username", { username, password });
  await signedIn();
}

export async function signOut() {
  await request("sign-out", {});
  set(null);
  reconnect();
}

export async function renameAccount(name: string) {
  await request("update-user", { name });
  if (account) set({ ...account, name });
}
