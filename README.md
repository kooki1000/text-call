# Ringtype

[![Checks](https://github.com/kooki1000/text-call/actions/workflows/checks.yml/badge.svg?branch=main)](https://github.com/kooki1000/text-call/actions/workflows/checks.yml)

A phone call made of typing. Your friend's screen rings, they answer, and you watch each other type as it happens, typos and second thoughts included.

<p align="center">
  <img src="docs/demo.gif" width="720" alt="Both phones in one call: Sam answers Mia, they watch each other type, Mia buzzes Sam, and both get a receipt.">
</p>

The main page, at `/`, says what a text call is and has one you can try. The app is at `/call`.

## Features

- Call a friend with a link or a QR code. Their screen rings and they answer or decline, with no account and nothing to install.
- Or make an account, add friends by username, see who's online and call them by name.
- Add people while you talk, up to four in a call. Leave whenever you like, and the others go on.
- Watch each other type, letter by letter. Your last line stays above the one you're writing.
- What you type is end-to-end encrypted. In a call to a friend, both phones show four emoji you can compare.
- Friend gone quiet? Buzz them and their screen shakes.
- Send one emoji on its own and it shows up big.
- Change your name before the call or in the middle of it.
- Lock your phone or lose Wi-Fi for up to 30 seconds and the call is still there.
- Get a receipt when you hang up, with numbers about the call and a picture to share. It never shows deleted text.
- Light and dark, following the phone. It can also be added to the home screen.

## How it works

One server runs on a computer and both phones talk to it over Socket.IO.

```mermaid
sequenceDiagram
  participant A as Caller
  participant S as Server
  participant B as Friend
  A->>S: New call
  S->>A: A link
  A-->>B: Sends the link any way you like
  B->>S: Opens it, and it rings
  B->>S: Answer
  loop While they type
    A->>S: My current line, locked
    S->>B: Passed on
    B->>S: My current line, locked
    S->>A: Passed on
  end
  A->>S: Hang up
  S->>A: Receipt
  S->>B: Receipt
```

Each phone sends its whole current line, at most about ten times a second, rather than single keys. That way autocorrect and a lost update sort themselves out with the next one. A line is locked on the phone before it is sent, with a secret that travels in the call link after the `#` or is agreed between two friends' phones, so the server can't read it. The server holds the locked lines only while the call lasts, so a phone that drops can get them back. What people type is never written to disk.

More in the [technical overview](docs/technical.md) and the [UI spec](docs/ui.md). Each part also has its own README: the [web app](app/README.md), the [phone app](mobile/README.md) and the [server](server/README.md).

## Built with

- React, TypeScript and Vite
- [TanStack Start](https://tanstack.com/start), which builds the main page as static HTML
- [Astryx](https://astryx.atmeta.com) components, styled with [StyleX](https://stylexjs.com)
- Bun and Socket.IO
- The [noble](https://paulmillr.com/noble/) cryptography libraries
- [Expo](https://expo.dev) and React Native for the iPhone and Android app
- [Better Auth](https://better-auth.com) and SQLite for accounts

## Running it

You need [Bun](https://bun.com), [mkcert](https://github.com/FiloSottile/mkcert), a computer to run the server, and two phones on the same Wi-Fi.

```sh
bun install
bun run cert    # once, and again if your computer's address changes
bun run build
bun run start
```

`bun run cert` also prints how to trust the certificate on a test phone. Your own phone needs that for signing in, the share sheet and Add to Home Screen. A friend who opens your link doesn't need it. `bun run start` prints the address to open. Tap **Start a call**, enter your name, tap **New call**, then scan the code with the second phone or send it the link. To try both sides on one computer, open the link in a private window.

To work on the code, run `bun run dev` and open http://localhost:5173. Before committing, `bun run check` runs the format check, the linter, the type check and the tests. `bun run fmt` formats the code with [Oxfmt](https://oxc.rs), and `bun run lint:fix` fixes what [Oxlint](https://oxc.rs) can.

`bun run test:browser` builds the website and makes a whole call in two browsers, with one of them losing its connection partway. It also tries the [two-phone demo](#two-phones-on-one-computer). It needs a browser the first time: `bunx playwright install chromium`. GitHub runs both commands and the phone app's type check on every pull request.

### Two phones on one computer

```sh
bun run demo
```

This opens nothing by itself: go to the address it prints. The page has both sides of a call, what the server sees between them and a Wi-Fi switch for each phone. See the [demo's README](demo/README.md).

### The app for iPhone and Android

The app in `mobile/` makes and joins calls by link, with the same server and the people on the website. You can also create an account in it, add friends by username and call them. It runs in the iOS Simulator, which needs Xcode, or in an Android emulator, which needs Android Studio.

With the server running:

```sh
cd mobile
bun install
bun run ios       # or: bun run android
bun run reverse   # Android only, once the emulator is up
```

The app looks for the server at `http://localhost:3000`. To try it on a real phone with [Expo Go](https://expo.dev/go), start it with `EXPO_PUBLIC_SERVER_URL=http://<computer's address>:3000 bun run start`.

## Limitations

- It isn't hosted. Both phones have to be on the same Wi-Fi as the computer, and some networks don't let devices reach each other.
- What you type is end-to-end encrypted, though names and timing aren't. Ringtype hasn't had an independent security review, so use it at your own risk and with caution.
- It rings only while the page is open. A closed phone won't ring.
- A call holds up to four people, and a line holds 120 characters, or 60 in Japanese, Chinese or Korean.
- Restarting the server ends every call.
- Signing in works over HTTPS, or on the computer itself. There is no password reset.
- A browser stays silent until the page is tapped, so the first ring can start late.
- It needs iOS 17.5 or Chrome 123, or later.

## What's next

Trying the website and the app on real phones. See [what comes next](docs/technical.md#what-comes-next).

## Credits

Inspired by [Jiffcy](https://jiffcy.com/).

## License

[MIT](LICENSE)
