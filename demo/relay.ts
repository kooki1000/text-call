/**
 * One phone's way to the server, which can be cut like a lost Wi-Fi signal. It
 * passes the bytes on without reading them. Each phone gets a port of its own, so
 * the browser keeps their seats and keys apart.
 */

import { connect, createServer, type AddressInfo, type Socket } from "node:net";

export async function createRelay(serverPort: number) {
  const open = new Set<Socket>();
  let cut = false;

  const drop = () => {
    for (const end of open) end.destroy();
  };

  const relay = createServer((phone) => {
    if (cut) return void phone.destroy();
    const server = connect(serverPort, "127.0.0.1");
    for (const end of [phone, server]) {
      open.add(end);
      // Each keystroke is a small packet, which mustn't wait for the next.
      end.setNoDelay(true);
      end.on("error", () => {});
      end.on("close", () => {
        open.delete(end);
        phone.destroy();
        server.destroy();
      });
    }
    phone.pipe(server).pipe(phone);
  });
  await new Promise<void>((resolve) => relay.listen(0, "127.0.0.1", resolve));

  return {
    port: (relay.address() as AddressInfo).port,
    /** Cutting drops what is connected and refuses whatever comes next. */
    setCut(next: boolean) {
      cut = next;
      if (cut) drop();
    },
    close() {
      drop();
      relay.close();
    },
  };
}
