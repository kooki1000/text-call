# Demo

Two phones in one call on one computer, with what the server sees between them. It shows [Ringtype](../README.md)'s live typing, its [encryption](../docs/technical.md#encryption) and how a call survives a lost connection, with no second device.

<p align="center">
  <img src="../docs/screenshots/demo-light.png" width="720" alt="Mia's and Sam's phones with Sam's Wi-Fi off. Between them, the server's list of locked lines, with Mia's last one kept for Sam.">
</p>

## Running it

From the repo root:

```sh
bun install
bun run demo    # builds the website and the page, then prints the address to open
```

Type on either phone. Switch one phone's Wi-Fi off, type on both, then switch it back on within 30 seconds. **Add people** on a phone gives a real link, so your own phone on the same Wi-Fi can join the call.

The page is at `http://127.0.0.1:4000`. `DEMO_PORT` changes the port. It only answers this computer.

## How it works

```mermaid
flowchart LR
  M[Mia's phone, in a frame] <--> R1[Relay] <--> S[Ringtype server]
  B[Sam's phone, in a frame] <--> R2[Relay] <--> S
  S --> P[The page's list]
```

- Both phones are the built website itself, each in a frame. Nothing in the app knows about the demo.
- Each phone reaches the server through a relay on a port of its own, so the browser keeps their seats and keys apart. Switching Wi-Fi off closes the relay.
- The list is what arrives at the server. The demo runs it in the same program and reads each message as it comes in.
- The page makes the call's secret and gives it to each phone after the `#`, as a call link does. The demo's program never has it.
- The lines both have typed when the page opens are written in [`page/useDemo.ts`](page/useDemo.ts). The page locks them and they go through the server like any other.
- It keeps no accounts: its database is in memory.

## What's here

| File | Does |
| --- | --- |
| `index.ts` | Starts the demo |
| `server.ts` | Runs the server, starts the call, notes what arrives and serves the page |
| `relay.ts` | A phone's connection, which can be cut |
| `shared.ts` | What the page and `server.ts` tell each other |
| `page/` | The page, and `seat.ts`, which gives a frame its seat |
| `vite.config.ts` | Builds the page into `dist/` |

`bun test demo` runs its tests, and `bun run test:browser` opens it in a browser too.
