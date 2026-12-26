# text-call

A phone call made of typing. Your friend's screen rings, they answer, and you watch each other type as it happens, typos and second thoughts included.

<!-- Add a short clip of a call here. -->

## Features

<!-- List each feature once it works. -->

## How it works

<!-- How text gets from one phone to the other, and what the server does. A diagram helps. -->

## Built with

- React, TypeScript and Vite
- [Astryx](https://astryx.atmeta.com) components, styled with [StyleX](https://stylexjs.com)
- Bun and Socket.IO

## Running it

You need [Bun](https://bun.com), [mkcert](https://github.com/FiloSottile/mkcert), a computer to run the server, and two phones on the same Wi-Fi.

```sh
bun install
bun run cert    # once, and again if your computer's address changes
bun run build
bun run start
```

`bun run cert` also prints how to trust the certificate on a test phone. `bun run start` prints the address to open. Enter your name, tap New call and send the link to the second phone. To try both sides on one computer, open the link in a private window.

To work on the code, run `bun run dev` and open http://localhost:5173. Before committing, `bun run check` runs the format check, the linter, the type check and the tests. `bun run fmt` formats the code with [Oxfmt](https://oxc.rs), and `bun run lint:fix` fixes what [Oxlint](https://oxc.rs) can.

## Limitations

<!-- What it doesn't do, and why. -->

## Credits

Inspired by [Jiffcy](https://jiffcy.com/).
