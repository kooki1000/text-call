# iPhone and Android app

[Ringtype](../README.md) as a native app, built with Expo (SDK 58), Expo Router and React Native. It makes and joins calls by link, signs people up and in, and has the friends list. What's typed is [end-to-end encrypted](../docs/technical.md#encryption). It uses the same [server](../server/README.md) as the website, so app and website users can call each other.

## What's here

| Path | Holds |
| --- | --- |
| `src/app/` | Expo Router routes, one file for each screen's address |
| `src/screens/` | The screens around a call, signing in and the friends list |
| `src/call/` | The live call |
| `src/lib/` | The server connection, accounts, storage and sounds |
| `src/ui/` | Shared pieces such as buttons and fields |
| `src/theme.ts` | The colors |
| `src/polyfills.ts` | What the app needs that React Native's engine lacks |
| `assets/` | The icons and sounds |

The messages, limits and receipt rules come from `../shared/`, the same code the website and server use.

## Running it

You need [Bun](https://bun.com), and Xcode for the iOS Simulator or Android Studio for an emulator. The app has its own dependencies, so install them here as well as at the root.

Start the server from the repo root (`bun run dev` works), then:

```sh
cd mobile
bun install
bun run ios       # or: bun run android
bun run reverse   # Android only, once the emulator is up
```

The app looks for the server at `http://localhost:3000`. To try it on a real phone with [Expo Go](https://expo.dev/go), set the computer's address:

```sh
EXPO_PUBLIC_SERVER_URL=http://<computer's address>:3000 bun run start
```

Signing in from a real phone only works over HTTPS, with the local certificate trusted. See [phone app](../docs/technical.md#phone-app) in the technical overview.

## Working on it

- Styles use React Native's `StyleSheet`, not StyleX, and colors come from `src/theme.ts`. Astryx is web only.
- Run `bun run typecheck` here, and `bun run check` at the root for formatting, lint and tests.
- After changing `../shared/sounds.ts`, run `bun run sounds` to rebuild the sound files.

It hasn't run on a real phone yet. [Status](../docs/technical.md#status) says what has been tried.
