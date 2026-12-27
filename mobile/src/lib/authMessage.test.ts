import { describe, expect, test } from "bun:test";
import { authMessage, signUpProblem } from "./authMessage";

describe("authMessage", () => {
  test("says what the server refused", () => {
    expect(authMessage(401, { code: "INVALID_USERNAME_OR_PASSWORD" })).toBe("Wrong username or password.");
    expect(authMessage(422, { code: "INVALID_USERNAME", message: "Username is invalid" })).toBe(
      "Wrong username or password.",
    );
    expect(authMessage(422, { code: "USERNAME_TOO_SHORT" })).toBe("Wrong username or password.");
    expect(authMessage(429, null)).toBe("Too many tries. Wait a few seconds.");
    expect(authMessage(400, { code: "NEW", message: "A new rule" })).toBe("A new rule");
    expect(authMessage(500, null)).toBe("Something went wrong. Try again.");
  });
});

describe("signUpProblem", () => {
  const good = { email: "koki@example.com", username: "koki_1", password: "three words here" };

  test("passes what the server takes", () => {
    expect(signUpProblem(good)).toBeUndefined();
  });

  test("catches what it doesn't", () => {
    expect(signUpProblem({ ...good, email: "koki" })).toBeDefined();
    expect(signUpProblem({ ...good, username: "ko" })).toBeDefined();
    expect(signUpProblem({ ...good, username: "sam.lee" })).toBeDefined();
    expect(signUpProblem({ ...good, username: "a".repeat(21) })).toBeDefined();
    expect(signUpProblem({ ...good, password: "fourteen chars" })).toBeDefined();
  });
});
