# Technical overview

How the app (working name Ringtype) is meant to work. This is the plan, and it is being built in stages. Screens, colors and behavior are in the [UI spec](ui.md).

It is a web app (PWA) for calls made of typing, between two to four people. Everyone sees the others' text change as it is typed.

## Stack

| Part | Choice |
| --- | --- |
| App | React, TypeScript, [TanStack Start](https://tanstack.com/start) on Vite |
| UI components | [Astryx](https://astryx.atmeta.com) |
| Styling | [StyleX](https://stylexjs.com) |
| Install to home screen | A web manifest, and a service worker made with [Workbox](https://developer.chrome.com/docs/workbox) |
| Server | Bun, TypeScript, Socket.IO through its [Bun engine](https://socket.io/blog/bun-engine/) |
| Storage | None. Calls live in the server's memory |
| Local certificate | [mkcert](https://github.com/FiloSottile/mkcert) |
| Linting and formatting | [Oxlint and Oxfmt](https://oxc.rs) |

Not included: accounts, a database, hosting and native apps.

Phones need iOS 17.5 or Chrome 123 and later, because Astryx colors use `light-dark()`.

## Styling

StyleX is required for all styling in this codebase.

- Components come from Astryx. Write our own only where Astryx has none, such as the live halves of a call.
- Styles are written with `stylex.create` and applied with `stylex.props`, or `xstyle` on Astryx components.
- Colors, spacing and corners use Astryx's tokens. Their values are set in `app/src/theme.ts` to match the UI spec.
- There are no `style` or `className` props, and the linter rejects them. The one CSS file, `app/src/global.css`, covers `html` and `body`.
- Vite compiles StyleX in this repo's code. Astryx ships already compiled.
- The theme adds its CSS from JavaScript, so the root route also writes it into the HTML. Without that, a page drawn at build time would first show in Astryx's colors.

## Pages

TanStack Start builds one app for the whole site.

- The main page, `/`, is the same for everyone, so the build [writes it out as HTML](https://tanstack.com/start/latest/docs/framework/react/guide/static-prerendering). It can be read before any JavaScript runs, and it never opens a connection.
- The app is at `/call`, and a call at `/c/<id>`. Call links can't be known ahead of time, so these get an empty shell, `_shell.html`, and the browser draws the page.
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
- It sends text files gzipped, which brings the first load from about 970 KB to 300 KB.
- The call link uses HTTP, so a friend needs no certificate.
- Without HTTPS, a phone [blocks the share sheet, the Clipboard API and service workers](https://developer.mozilla.org/docs/Web/Security/Secure_Contexts/features_restricted_to_secure_contexts). Installing on Android and notifications need it too. The link's Copy button uses the older copy command there instead.
- The QR code of the link is made on the phone with [lean-qr](https://github.com/davidje13/lean-qr), so the link goes to no other service.
- The test phones have the mkcert certificate installed and trusted.
- Some Wi-Fi networks stop devices reaching each other, so this is checked first.

## Code layout

| Path | Holds |
| --- | --- |
| `app/` | The React app |
| `app/src/routes/` | One file for each address. The call screens are under `_app` |
| `app/src/site/` | The main page |
| `server/index.ts` | Serves the built files and runs Socket.IO |
| `server/calls.ts` | Call states, seats and limits (tested) |
| `shared/protocol.ts` | Messages, with their size and rate limits |
| `shared/receipt.ts` | How each receipt number is counted (tested) |

The project also has commands to develop, build, start and test.

## Calls

- A call is ringing, live, ended or missed. The server decides which.
- Each call has a random link and up to four people. There is one kind of call: it starts when the first friend answers, and anyone who opens the link after that can join while there is room. A fifth person is refused until someone leaves.
- Four is the most a phone has room for with the keyboard open. The limit is `MAX_PEOPLE` in `shared/protocol.ts`. [Jiffcy](https://jiffcy.com/) stops at four too.
- Each person has a private, numbered seat. The caller's is 0, and a number is never used again, so a late update can't end up under someone else's name. One call hands out 12 seats at most, so people coming and going can't make its receipt grow without end.
- Hanging up only gives up your own seat. The call goes on, even without the caller, until one person is left.
- Declining tells the caller who declined. The call keeps ringing, since others may have the link.
- Both people set a name before the call, on Home or on the incoming call screen, both filled with the name last used, and can change it during the call. The server keeps it with their seat and tells the other phones. Names are up to 24 characters and can't be blank: the caller has to enter one, a friend who doesn't is called "Friend", and clearing a name during a call keeps the old one.
- Each phone saves a code to take back its own seat. Socket.IO's [own recovery](https://socket.io/docs/v4/connection-state-recovery/) doesn't always work. The friend's phone makes its code before answering, so a lost reply can't lock them out. Hanging up and renaming send the code too, so they still count when tapped offline.
- An unanswered call rings for 5 minutes, then counts as missed. Cancelling does the same.
- A ringing call stays open while the caller is away. This matters because [leaving Safari or locking an iPhone closes the connection](https://bugs.webkit.org/show_bug.cgi?id=247943), which happens when the caller goes to send the link. If a friend answers meanwhile, the caller has 2 minutes to get back.
- The browser's Back button hangs up. During a call it stays on the page and shows the receipt, like End call. While the call still rings it cancels and goes Home. A friend who opened the link directly has no page of the app to go back to, so Back leaves it and the call holds their seat.
- A live call holds a dropped phone's seat for 30 seconds, and then it counts as leaving. The others see that they're reconnecting. A phone that joins or comes back gets everyone's current lines. The server holds those lines for this, only while the call lasts.
- A finished call keeps only its link and outcome, so a late friend sees a missed call. A server restart clears everything.

## Typing

- A phone sends the whole current line on each change, not single keys, which copes with autocorrect.
- It sends at most about ten updates a second and always includes the last change.
- The server forwards each update to the other phones, with the seat it came from. It ignores lines over 120 characters, with wide characters such as Japanese counting as two, and updates that come too fast.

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
- Each phone counts its own letters and sends running totals with every update. The server holds them and returns them on rejoin, so a reload doesn't start from zero.
- Letters taken back are counted by the line getting shorter, since phone keyboards don't reliably report Backspace. Starting a new line doesn't count, and nor does a keyboard turning what was typed into other characters, such as kana into kanji.
- It can be saved as an image through the share sheet or a long press. The share sheet needs HTTPS, so over plain HTTP the image is shown to press and hold.

## Phone limits

- The Answer tap turns on sound and opens the keyboard. Before any tap, the browser may keep the ringtone silent.
- An iPhone won't open the caller's keyboard by itself, so the caller needs a "tap to type" state.
- Everyone's lines must stay visible with the keyboard open in iPhone Safari and Android Chrome.
- An iPhone [doesn't let a web page vibrate](https://caniuse.com/vibration), so there a buzz only shakes and sounds.
- Over plain HTTP the text isn't encrypted. That is fine for a demo, not for private messages.

## Installing

- The app can be added to the home screen and then opens without the browser's bars. On an iPhone this is Share, then Add to Home Screen. On Android it is in the browser's menu.
- This needs HTTPS. A friend who only opens the link doesn't need to install anything.
- A service worker keeps a copy of the app. After rebuilding, the first load can still show the old version, and the next one shows the new.

## Build order

| Stage | Done when |
| --- | --- |
| 0. Setup | A blank app opens over HTTPS on the computer and both phones |
| 1. Live text | Typing on one phone shows on the other straight away |
| 2. Calling | A friend answers from a link, and an old link shows a missed call |
| 3. Dropped calls | A phone can be locked mid-call and rejoin |
| 4. Receipt | Both phones show the same numbers, even after a drop |
| 5. Look and sound | It matches the UI spec and opens full screen from its own icon |
| 6. Finish | Someone new finishes a call unaided, and the clip and README are done |

## Still open

- Which receipt numbers stay. The app shows all of the ones above for now.
- Ringing a closed app (suggested: no). It would mean saving a friend's notification address.
