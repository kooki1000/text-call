/**
 * Where the Ringtype server is. A simulator reaches the computer running it at
 * localhost (an Android emulator after `bun run reverse`). For a real phone, set
 * EXPO_PUBLIC_SERVER_URL before starting.
 */
export const SERVER_URL = (process.env.EXPO_PUBLIC_SERVER_URL ?? "http://localhost:3000").replace(/\/+$/, "");

/** The server reads this to know that a request is from its own site or an app. */
export const SERVER_ORIGIN = SERVER_URL.replace(/^(https?:\/\/[^/]+).*$/, "$1");
