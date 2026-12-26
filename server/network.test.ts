import { expect, test } from "bun:test";
import { rankAddresses } from "./network";

test("prefers Wi-Fi over a virtual machine bridge or a VPN", () => {
  expect(
    rankAddresses([
      { name: "bridge100", address: "192.168.64.1" },
      { name: "utun3", address: "10.8.0.2" },
      { name: "en0", address: "10.0.0.12" },
    ])[0],
  ).toBe("10.0.0.12");
});
