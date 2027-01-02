# Technical overview

How Ringtype (a working name) works. The web app is built, and [Status](#status) says what has been tried and what comes next. Screens, colors and behavior are in the [UI spec](ui.md).

It is a web app (PWA) for calls made of typing, between two to four people. Everyone sees the others' text change as it is typed.

## Stack

| Part | Choice |
| --- | --- |
| App | React, TypeScript, [TanStack Start](https://tanstack.com/start) on Vite |
| iPhone and Android app | [Expo](https://expo.dev) and React Native |
| UI components | [Astryx](https://astryx.atmeta.com) |
| Styling | [StyleX](https://stylexjs.com) |
| Install to home screen | A web manifest, and a service worker made with [Workbox](https://developer.chrome.com/docs/workbox) |
| Server | Bun, TypeScript, Socket.IO through its [Bun engine](https://socket.io/blog/bun-engine/) |
| Accounts | [Better Auth](https://better-auth.com), inside the same server |
| Encryption | The [noble](https://paulmillr.com/noble/) libraries |
| Storage | Accounts, sessions and friendships in SQLite. Calls live in the server's memory |
| Local certificate | [mkcert](https://github.com/FiloSottile/mkcert) |
| Linting and formatting | [Oxlint and Oxfmt](https://oxc.rs) |

There is no hosting.

Phones need iOS 17.5 or Chrome 123 and later, because Astryx colors use `light-dark()`.

## Styling

StyleX is required for all styling on the website. The [phone app](#phone-app) uses React Native's own `StyleSheet` instead. StyleX can run there through [React Strict DOM](https://facebook.github.io/react-strict-dom), which we chose not to add.

- Components come from Astryx. Write our own only where Astryx has none, such as the live halves of a call.
- Styles are written with `stylex.create` and applied with `stylex.props`, or `xstyle` on Astryx components.
- Colors, spacing and corners use Astryx's tokens. Their values are set in `app/src/theme.ts` to match the UI spec.
- There are no `style` or `className` props, and the linter rejects them. The one CSS file, `app/src/global.css`, covers `html` and `body`.
- Vite compiles StyleX in this repo's code. Astryx ships already compiled.
- The theme adds its CSS from JavaScript, so the root route also writes it into the HTML. Without that, a page drawn at build time would first show in Astryx's colors.

## Pages

TanStack Start builds one app for the whole site.

- The main page, `/`, is the same for everyone, so the build [writes it out as HTML](https://tanstack.com/start/latest/docs/framework/react/guide/static-prerendering). It can be read before any JavaScript runs, and it never opens a connection.
- The app is at `/call`, and a call at `/c/<id>`. Signing in adds `/signin`, `/signup` and `/account`. Call links can't be known ahead of time, so these get an empty shell, `_shell.html`, and the browser draws the page.
- An app on the home screen opens at `/call`.
- The build writes plain files to `dist/client`. Nothing renders pages while the app runs.
- After the build, `scripts/sw.ts` makes the service worker, so that it sees the finished files. vite-plugin-pwa doesn't work with TanStack Start [yet](https://github.com/TanStack/router/issues/4988).

## Running setup

One Bun server on a computer serves the app and handles the calls. Phones on the same Wi-Fi open the app from it.

```mermaid
flowchart LR
  A[Caller's phone] <-->|HTTPS| S[Bun server]
  S <-->|HTTP| B[Friend's phone]
```

- The server listens on both HTTPS and plain HTTP.
- It sends text files gzipped, which brings the app's first load from about 1.1 MB to 330 KB.
- The call link uses HTTP, so a friend needs no certificate.
- Without HTTPS, a phone [blocks the share sheet, the Clipboard API and service workers](https://developer.mozilla.org/docs/Web/Security/Secure_Contexts/features_restricted_to_secure_contexts). Installing on Android and notifications need it too. The link's Copy button uses the older copy command there instead.
- The QR code of the link is made on the phone with [lean-qr](https://github.com/davidje13/lean-qr), so the link goes to no other service.
- A test phone needs the mkcert certificate installed and trusted. `bun run cert` makes it and says how.
- Some Wi-Fi networks stop devices reaching each other.

## Code layout

| Path | Holds |
| --- | --- |
| `app/` | The React app |
| `app/src/routes/` | One file for each address. The call screens are under `_app` |
| `app/src/screens/`, `app/src/call/` | The screens around a call, and the live call |
| `app/src/account/`, `app/src/friends/` | Signing in, and the friends list |
| `app/src/site/` | The main page |
| `app/src/ui/`, `app/src/lib/`, `app/src/receipt/` | Shared pieces, helpers and the receipt picture |
| `mobile/` | The iPhone and Android app |
| `demo/` | [Two phones on one computer](#demo) |
| `server/app.ts` | Serves the built files and runs Socket.IO |
| `server/index.ts` | Starts it over HTTP, and over HTTPS if there is a certificate |
| `server/calls.ts` | Call states, seats and limits (tested) |
| `server/auth.ts` | Sign-up, sign-in, and who a connection belongs to (tested) |
| `server/data.ts` | Opens the database and the sign-in secret |
| `server/friends.ts` | Friend requests and friendships (tested) |
| `shared/account.ts` | The limits on usernames and passwords |
| `shared/protocol.ts` | Messages, with their size and rate limits |
| `shared/seal.ts`, `shared/exchange.ts`, `shared/bytes.ts` | Locking lines, and how two friends' phones agree on a secret (tested) |
| `shared/receipt.ts` | How each receipt number is counted (tested) |
| `shared/line.ts`, `shared/throttle.ts` | What happens to a line as it is typed, and how often it is sent (tested) |
| `shared/names.ts`, `shared/receiptRows.ts`, `shared/sounds.ts` | The list of names, the receipt's rows and the notes of the sounds |
| `scripts/` | The local certificate and the service worker |
| `e2e/` | Browser tests of a whole call and of the demo |

The project also has commands to develop, build, start and test.

## Checks

[GitHub Actions](https://docs.github.com/en/actions) runs these on every pull request and on `main`, as set out in `.github/workflows/checks.yml`.

- `bun run check`: format, lint, types and the tests beside the code.
- `bun run test:browser`: a call between two [Playwright](https://playwright.dev) browsers, against the built website. The friend's browser goes through a small proxy that the test cuts and restores, so it really is offline. Both type during the gap, each must then see the other's words, and the two receipts must match. It uses only what is on the screens, so a change to the messages doesn't break it.
- The same command tries the [demo](#demo) in a browser.
- `bun run typecheck` in `mobile/`.

## Demo

`bun run demo` shows both sides of a call on one computer, with what the server sees between them. It is in `demo/`, apart from the website and the phone app, and neither has any code for it.

- The two phones are the built website in frames. A relay between each and the server gives it a port of its own, so the browser keeps their seats and keys apart, and closing the relay is its Wi-Fi switch.
- The demo runs the server in its own process to list what arrives: the start of each locked line, and buzzes.
- The page starts with a few lines already typed. It locks them itself, with a secret the demo's program never sees.
- The copy of the website it serves has an empty service worker, so that a phone's next call isn't answered from a cache.

[demo/README.md](../demo/README.md) has more, and the [UI spec](ui.md#demo) shows it.

## Phone app

`mobile/` is an [Expo](https://docs.expo.dev) app (SDK 58) with [Expo Router](https://docs.expo.dev/router/introduction/). It makes and joins calls by link, signs people up and in, and has the friends list. Its screens follow the website's, and [the UI spec](ui.md#phone-app) says where they differ.

- It has its own `package.json` and lockfile instead of being a Bun workspace, so the website and the app each keep their own copy of React. Metro also watches `shared/`, which both import.
- It talks to the same server over a WebSocket and sends an `Origin` header with the server's address.
- It locks lines with the same code as the website. A call's secret comes from a pasted or opened link, or from the [exchange](#the-secret) with a friend.
- [Sign-in](#sign-in) is plain requests to Better Auth, without its Expo plugin. The session cookie stays in the phone's own cookie store, which also sends it with the call connection, so the app reconnects that after signing in or out.
- The server is `http://localhost:3000` unless `EXPO_PUBLIC_SERVER_URL` says otherwise. The iOS Simulator reaches the computer there. An Android emulator does after `bun run reverse`, which keeps the request coming from the computer itself, as signing in over plain HTTP needs. A real phone can only sign in over HTTPS, with the mkcert certificate trusted.
- React Native's JavaScript engine, Hermes, has no `Intl.Segmenter`, `Intl.ListFormat`, `toSorted` or the regex `v` flag. `mobile/src/polyfills.ts` adds the first and third, and `shared/` does without the others. Its `TextDecoder` has no Shift-JIS either, so the QR code is made without that mode.
- Styles are written with `StyleSheet`, and `mobile/src/theme.ts` holds the UI spec's colors.
- The sounds are WAV files made from `shared/sounds.ts` with `bun run sounds`.
- `bun run check` at the root formats, lints and tests the app too. Its type check is `bun run typecheck` in `mobile/`.

## Sign-in

Calls need no account. Signing in is for the [friends list](#friends). The website uses Better Auth's [React client](https://better-auth.com/docs/concepts/client), in `app/src/account/client.ts`.

- [Better Auth](https://better-auth.com) answers under `/api/auth/`. Sign-up (`sign-up/email`) takes an email, a username, a password and a name, which can be empty. Signing in (`sign-in/username`) takes the username and password. `get-session` and `sign-out` do what they say.
- A username is 3 to 20 letters, digits or `_`, kept in lower case, and can't be changed. A password is at least 15 characters. A name follows the same rules as in a call, and an empty one becomes the username.
- Passwords are kept as Argon2id hashes, made by [Bun](https://bun.com/docs/guides/util/hash-a-password).
- Accounts are in `data/ringtype.sqlite`, next to the secret that signs sessions. Both are made on the first start and are left out of git. `DATA_DIR` moves them and `BETTER_AUTH_SECRET` replaces the secret. Changing the secret signs everyone out.
- A session lasts 7 days and is renewed with use. It records the IP address and browser. The cookie is `HttpOnly` and `SameSite=Lax`, and `Secure` over HTTPS.
- Over plain HTTP only the computer running the server can sign in, so a password never crosses the Wi-Fi unencrypted. This goes for the dev server too.
- Each address gets 3 sign-ins or sign-ups in 10 seconds. Requests from another site's pages are refused.
- A call connection takes its account from the cookie when it connects. The people in a call are sent each other's usernames. Someone who only has the link isn't. Signing out drops the connection, and it comes back as a guest. After signing in, a page has to reconnect its socket, and the website does, also after a sign-in from another tab.
- Call links are plain HTTP, so someone who opens one joins as a guest, even with an account.
- The website offers no sign-in over plain HTTP from another device, where it couldn't work.
- There is no email check or password reset. Signing up with an email that's taken says so.
- The [phone app](#phone-app) sends an `Origin` header with the server's address, which requests that change something need, such as signing out.

## Friends

The events and their types are in `shared/protocol.ts`, and only a signed-in connection can use them.

- `addFriend` asks by username. The other person accepts with `acceptFriend`, or by asking back. Friends can't be added by email.
- `removeFriend` ends a friendship, declines a request or takes one back. Nobody is told, though their list changes.
- The server sends the whole list as `friends`, on connecting and after every change: friends with who is online, requests to answer, and usernames you've asked. You don't learn someone's name until they accept.
- Online means they have Ringtype open and are signed in, on any tab or device.
- `callFriend` starts an ordinary call and rings every connection the friend has, which get it in `ringing`. They answer with `answer` or turn it down with `decline`, like any call.
- It rings for 45 seconds. Declining, cancelling or unfriending ends it sooner, and to the caller a decline looks like no answer. An account rings one friend at a time.
- Each account gets 10 requests at once and then one every 6 seconds, which keeps trying usernames slow. Signing up also says if one is taken, limited like signing in. Better Auth's `is-username-available` is turned off.
- An account can have 200 requests out, counting those accepted.
- Friendships are kept next to the accounts and are deleted with them.
- On the website, any screen of the app can be rung and goes to `/c/<id>` for it, except a screen that's already on a call. The main page never connects, so it doesn't ring.
- The [phone app](#phone-app) does the same. The server's news about a call doesn't say which one, so only one of its call screens can be listening: a receipt stops listening and is covered, and any other finished screen is replaced.

## Calls

- A call is ringing, live, ended or missed. The server decides which.
- Each call has a random link and up to four people. There is one kind of call: it starts when the first friend answers, and anyone who opens the link after that can join while there is room. A fifth person is refused until someone leaves.
- Four is the most a phone has room for with the keyboard open. The limit is `MAX_PEOPLE` in `shared/protocol.ts`. [Jiffcy](https://jiffcy.com/) stops at four too.
- Each person has a private, numbered seat. The caller's is 0, and a number is never used again, so a late update can't end up under someone else's name. One call hands out 12 seats at most, so people coming and going can't make its receipt grow without end.
- Hanging up only gives up your own seat. The call goes on, even without the caller, until one person is left.
- Declining tells the caller who declined. The call keeps ringing, since others may have the link.
- Both people set a name before the call, on Home or on the incoming call screen, both filled with the name last used, and can change it during the call. The server keeps it with their seat and tells the other phones, and each phone also [locks its own name in](#lines-and-receipts) with what it types. Names are up to 24 characters and can't be blank: the caller has to enter one, a friend who doesn't is called "Friend", and clearing a name during a call keeps the old one.
- Each phone saves a code to take back its own seat. Socket.IO's [own recovery](https://socket.io/docs/v4/connection-state-recovery/) doesn't always work. The friend's phone makes its code before answering, so a lost reply can't lock them out. Hanging up and renaming send the code too, so they still count when tapped offline.
- An unanswered call rings for 5 minutes, then counts as missed. Cancelling does the same.
- A ringing call stays open while the caller is away. This matters because [leaving Safari or locking an iPhone closes the connection](https://bugs.webkit.org/show_bug.cgi?id=247943), which happens when the caller goes to send the link. If a friend answers meanwhile, the caller has 2 minutes to get back.
- The browser's Back button hangs up. During a call it stays on the page and shows the receipt, like End call. While the call still rings it cancels and goes Home. A friend who opened the link directly has no page of the app to go back to, so Back leaves it and the call holds their seat.
- A live call holds a dropped phone's seat for 30 seconds, and then it counts as leaving. The others see that they're reconnecting. A phone that joins or comes back gets everyone's current lines. The server holds those lines, [locked](#encryption), for this, only while the call lasts.
- A finished call keeps only its link and outcome, so a late friend sees a missed call. A server restart clears everything.

## Typing

- A phone sends the whole current line on each change, not single keys, which copes with autocorrect.
- It sends at most about ten updates a second and always includes the last change.
- Each update is [locked](#encryption) before it leaves the phone. The server forwards it to the other phones, with the seat it came from, and ignores updates that are the wrong size or come too fast.
- A line holds 120 characters, with wide characters such as Japanese counting as two. The server can't see a line, so each phone cuts off its own and refuses a longer one from anyone else.

## Encryption

What people type is locked on their phone and unlocked only on the phones in the call. The server passes it on and holds it, but can't read it. The code is in `shared/seal.ts` and `shared/exchange.ts`, and the website and the app both use it.

The cipher, the key agreement and the hashes come from the [noble libraries](https://paulmillr.com/noble/): XChaCha20-Poly1305 from `@noble/ciphers`, X25519 from `@noble/curves`, and HKDF and SHA-256 from `@noble/hashes`. Their versions are pinned. Outside firms have audited them, though not the exact versions used here. Random bytes come from `crypto.getRandomValues` on the website, and in the app from `getRandomValues` in `expo-crypto`. Its `getRandomBytes` is avoided, since a development build can fall back to `Math.random` there.

### The secret

Each call has a secret of 16 random bytes, which each phone keeps until the call is over.

- A call by link carries it after the `#` in the link, a part that browsers don't send to the server. Anyone with the link can join and read, so the link is as private as the call. A link without it says it is incomplete.
- A call to a friend has no link, so the two phones agree on one:
  1. The caller rings with a SHA-256 fingerprint of a new public key.
  2. The friend answers with their own public key.
  3. The caller sends their public key, and the secret locked with the key the two now share.
- From what they share, both phones also work out four emoji out of 64, shown behind the lock by the call's timer. A server that slipped in keys of its own would leave the two phones with different emoji, except by a chance of about 1 in 16 million. The fingerprint holds it to that one try, because it has to pick its keys before it can know what they lead to. [Telegram's calls](https://core.telegram.org/api/end-to-end/voice-calls) work the same way.
- **Add people** in a friend call makes an ordinary link with the same secret. The emoji only check the two phones that agreed on it.
- A phone that already has the secret from a link keeps it, whatever the server says about a call ringing.

### Lines and receipts

- A line, the one before it and their writer's name are padded to 1152 bytes and locked with a key derived from the secret and the call, with a new random nonce each time. Every locked line is the same size, so its length says nothing about what was typed.
- Each one is tied to its call, seat and number in order. A phone can't open one that was changed or moved, and says "Can’t unlock their words". It also ignores one older than the last it got.
- The letter counts for the receipt are locked apart from the words, with the name again. A receipt carries only these, so someone who joins late never gets the words of someone who left.
- The name in the lock is the one the writer's phone has, not one the server sent back, and it is the name the others show beside the words and the counts. A new name sends the line again. In a call to a friend it starts as the account's name, which the server keeps.

### What it doesn't cover

- The server still sees who is in a call, their names and usernames, when each of them types, and the buzzes.
- On the website, the code that does the locking comes from the server. A dishonest server, or someone who can change plain HTTP on the way, could send a page that gives the words away. The app carries its own code, so it is better protected.
- The seat numbers and who has joined or left are the server's word, and so is the name by someone who hasn't typed yet.
- Old lines are only refused while the call is on screen, so after a reload a server could show an earlier line again.
- Anyone holding an unlocked phone in a call can read it.
- Ringtype hasn't had an independent security review.

## Buzz

- A buzz carries no data. The server passes it to everyone else in the call, only while it is live.
- A phone can buzz once every 3 seconds. The button waits that long, and the server allows two together in case Wi-Fi delivers them at once.
- One tapped while offline is dropped, not sent later.

## Receipt

Shown to everyone after hang-up: call length, longest pause, time typed together, letters typed and letters taken back, plus a closing line picked from those numbers. It never shows deleted text.

- The server times the call, pauses and overlaps on its own clock. A pause is when nobody types. Time with only one phone there isn't counted as one, and a call that ends because the others never came back stops at the moment the last of them dropped.
- "Typed together" counts the times two or more people were typing at once: one typed in the middle of the other's typing. A quick reply doesn't count.
- Hanging up leaves the call screen at once. The phone sends the hang-up again after each reconnect until the server answers, so a dead connection can't lose it or the receipt.
- It arrives with the end of the call. A phone that missed the end can fetch it for 10 minutes. After that the server forgets it, and only the tab that shows it has it, until Done.
- Someone who leaves a group early gets a receipt up to that moment. The final one still counts their letters, or leaves them out if they never typed.
- A call that never had two phones in it has no receipt.
- Each phone counts its own letters and sends running totals, locked, with every update. The server holds them and returns them on rejoin, so a reload doesn't start from zero. Each phone unlocks the counts on a receipt and adds them to it.
- Letters taken back are counted by the line getting shorter, since phone keyboards don't reliably report Backspace. Starting a new line doesn't count, and nor does a keyboard turning what was typed into other characters, such as kana into kanji.
- It can be saved as an image through the share sheet or a long press. The share sheet needs HTTPS, so over plain HTTP the image is shown to press and hold.

## Phone limits

- The Answer tap turns on sound and opens the keyboard. Before any tap, the browser may keep the ringtone silent.
- An iPhone won't open the caller's keyboard by itself, so their half reads "Tap to type" until they do.
- The call screen makes text smaller to keep everyone's lines above the keyboard. With very little room, a long line loses its first rows.
- An iPhone [doesn't let a web page vibrate](https://caniuse.com/vibration), so there a buzz only shakes and sounds.
- Over plain HTTP what you type is still [locked](#encryption), but the page itself isn't protected on the way. See [what it doesn't cover](#what-it-doesnt-cover).

## Installing

- The app can be added to the home screen and then opens without the browser's bars. On an iPhone this is Share, then Add to Home Screen. On Android it is in the browser's menu.
- This needs HTTPS. A friend who only opens the link doesn't need to install anything.
- A service worker keeps a copy of the app. After rebuilding, the first load can still show the old version, and the next one shows the new.

## Status

The web app is built: live typing, calling by link, dropped connections, the receipt, the look and sounds, and then Copy and QR sharing, Buzz, big emoji, group calls, the main page, sign-in with a friends list, end-to-end encryption and the [two-phone demo](#demo).

It has been tested in desktop browsers at phone sizes, not yet on real phones. Sound, sharing, installing, Japanese typing, a group call on a small screen, signing in over HTTPS and holding a friend's name to remove them are the things to try there. The phone app has run in Expo Go on the iOS Simulator and an Android emulator, friends, calling a friend and encryption included. It hasn't run on a real phone.

## What comes next

| Step | Status |
| --- | --- |
| Mockups for sign-in, friends and the mobile app | Approved |
| Sign-in on the server, with [Better Auth](https://better-auth.com) | Done |
| Friends list on the server, and calling a friend | Done |
| Sign-in and friends on the website | Done |
| One [React Native](https://reactnative.dev) app for iPhone and Android | Built |
| [End-to-end encryption](#encryption) | Done |
| [Two phones on one computer](#demo) | Done |
| Trying the website and the app on real phones | Next |

- Signing up takes an email, a username and a password, because Better Auth needs an email.
- Friends are added by username only, not by email.
- Answering a call link will still need no account.
- The mobile app shares the server, the messages and the receipt rules. Its screens are rebuilt, since Astryx is for the web. Simulators are enough for it.

## Still open

- Which receipt numbers stay. The app shows all of the ones above.
- Ringing a closed app isn't planned. It would mean saving a friend's notification address.
