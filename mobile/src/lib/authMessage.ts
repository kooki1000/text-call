/** Words for what the server's accounts refuse. */
import { MAX_USERNAME, MIN_PASSWORD } from "../../../shared/account";

const messages: Record<string, string> = {
  INVALID_USERNAME_OR_PASSWORD: "Wrong username or password.",
  USERNAME_IS_ALREADY_TAKEN: "That username is taken.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "That email already has an account.",
  INVALID_EMAIL: "That isn’t an email address.",
  HTTPS_REQUIRED: "Signing in from a phone needs the server’s HTTPS address.",
};

export function authMessage(status: number, answer: unknown) {
  if (status === 429) return "Too many tries. Wait a few seconds.";
  const { code, message } = (answer ?? {}) as { code?: string; message?: string };
  return (code && messages[code]) || message || "Something went wrong. Try again.";
}

const USERNAME = new RegExp(`^[A-Za-z0-9_]{3,${MAX_USERNAME}}$`);

/** What's wrong with a new account's details, before asking the server. */
export function signUpProblem({ email, username, password }: { email: string; username: string; password: string }) {
  if (!/^\S+@\S+\.\S+$/.test(email)) return "Enter your email.";
  if (!USERNAME.test(username)) return `A username is 3 to ${MAX_USERNAME} letters, numbers or _.`;
  // Counted as the server counts it.
  if (password.length < MIN_PASSWORD) return `A password is at least ${MIN_PASSWORD} characters.`;
}
