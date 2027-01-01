# Server

The one server behind [Ringtype](../README.md), written in TypeScript for Bun. It serves the built website, runs calls over Socket.IO, and handles accounts with [Better Auth](https://better-auth.com). The [web app](../app/README.md) and the [phone app](../mobile/README.md) both talk to it.

## What's here

| File | Does |
| --- | --- |
| `index.ts` | Starts the server over HTTP, and over HTTPS if there's a certificate |
| `app.ts` | Serves requests and handles Socket.IO events |
| `calls.ts` | Call states, seats and limits |
| `auth.ts` | Sign-up, sign-in, and who a connection belongs to |
| `friends.ts` | Friend requests and friendships |
| `data.ts` | Opens the database and the sign-in secret |
| `static.ts` | Sends the built site, gzipped |
| `network.ts` | Finds the computer's address for call links |
| `limiter.ts` | Rate limiting |
| `config.ts` | Ports, paths and environment variables |

Message types and their limits are in `../shared/protocol.ts`.

## What it keeps

Accounts, sessions and friendships go in SQLite, in `data/` at the repo root, next to the secret that signs sessions. Both are made on the first start and left out of git.

Calls live only in memory, so a restart ends them all. What people type arrives [locked](../docs/technical.md#encryption), so the server can't read it, and is never written to disk.

## Running it

From the repo root:

```sh
bun install
bun run cert          # optional, for HTTPS (needs mkcert)
bun run build
bun run start         # HTTP on 3000, HTTPS on 3443
bun run dev           # or, while working on the code
bun test server       # the server's tests
```

| Variable | Default | Sets |
| --- | --- | --- |
| `HTTP_PORT` | `3000` | The HTTP port. `bun run dev` expects 3000 |
| `HTTPS_PORT` | `3443` | The HTTPS port |
| `LINK_HOST` | Found automatically | The address in call links |
| `DATA_DIR` | `data/` | Where the database and secret are |
| `BETTER_AUTH_SECRET` | Made on first start | The secret that signs sessions |

The [technical overview](../docs/technical.md) explains how [calls](../docs/technical.md#calls), [sign-in](../docs/technical.md#sign-in) and [friends](../docs/technical.md#friends) work.
