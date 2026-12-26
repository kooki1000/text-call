import { networkInterfaces } from "node:os";

interface Address {
  name: string;
  address: string;
}

/**
 * Wi-Fi and Ethernet come before VPNs and virtual machines, which often use
 * the same ranges as home networks.
 */
export function rankAddresses(found: Address[]): string[] {
  const rank = ({ name, address }: Address) =>
    (/^(en|eth|wl)/.test(name) ? 0 : 2) + (address.startsWith("192.168.") ? 0 : 1);
  return [...found].sort((a, b) => rank(a) - rank(b)).map((entry) => entry.address);
}

/** This computer's IPv4 addresses on local networks, most likely Wi-Fi address first. */
export function lanAddresses(): string[] {
  const found: { name: string; address: string }[] = [];
  for (const [name, addresses] of Object.entries(networkInterfaces())) {
    for (const { family, internal, address } of addresses ?? []) {
      if (family === "IPv4" && !internal && !address.startsWith("169.254.")) found.push({ name, address });
    }
  }
  return rankAddresses(found);
}
