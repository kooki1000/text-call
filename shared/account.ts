/** The limits on an account, the same for the server and the screens. */

/** Usernames are letters, digits and _, kept in lower case. */
export const MAX_USERNAME = 20;
/** A username field as you type in it. */
export const cleanUsername = (text: string) => text.toLowerCase().replace(/[^a-z0-9_]/g, "");
/** A password is the only step, so it's long. A few words are enough. */
export const MIN_PASSWORD = 15;
