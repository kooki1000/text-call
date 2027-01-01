# Web app

The [Ringtype](../README.md) website: the main page at `/`, and the app at `/call`, where people ring each other and type live. It's a PWA built with React, TanStack Start and Vite, with [Astryx](https://astryx.atmeta.com) components styled with StyleX.

## What's here

| Path | Holds |
| --- | --- |
| `src/routes/` | One file for each address. The call screens are under `_app` |
| `src/screens/` | The screens around a call, such as ringing and the receipt |
| `src/call/` | The live call: typing, buzzing and adding people |
| `src/account/`, `src/friends/` | Signing in, and the friends list |
| `src/site/` | The main page, with its demo and screenshots |
| `src/ui/`, `src/lib/`, `src/receipt/` | Shared pieces, helpers and the receipt picture |
| `src/socket.ts` | The connection to the [server](../server/README.md) |
| `src/theme.ts` | Colors, spacing and corners |
| `public/` | The web manifest and icons |

`src/routeTree.gen.ts` is generated, so don't edit it.

## Running it

There's no `package.json` here, so run everything from the repo root.

```sh
bun install
bun run dev      # app on http://localhost:5173, server on port 3000
bun run build    # writes the site and its service worker to dist/client
bun run start    # serves the built site
```

## Working on it

- Check whether Astryx has a component before writing one.
- Style with `stylex.create`, using Astryx's tokens for colors, spacing and corners. No `style` or `className` props, and no new CSS files.
- The [UI spec](../docs/ui.md) says how each screen looks and behaves, and the [technical overview](../docs/technical.md) how it all works.
