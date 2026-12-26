import { networkInterfaces } from "node:os";

/** This computer's IPv4 addresses on local networks, most likely Wi-Fi address first. */
export function lanAddresses(): string[] {
  const found: { name: string; address: string }[] = [];
  for (const [name, addresses] of Object.entries(networkInterfaces())) {
    for (const { family, internal, address } of addresses ?? []) {
      if (family === "IPv4" && !internal && !address.startsWith("169.254.")) found.push({ name, address });
    }
  }
  // Home networks use these ranges. VPNs and virtual machines often add others.
  const rank = ({ name, address }: (typeof found)[number]) =>
    (address.startsWith("192.168.") ? 0 : 2) + (/^(en|eth|wl)/.test(name) ? 0 : 1);
  return found.sort((a, b) => rank(a) - rank(b)).map((entry) => entry.address);
}
