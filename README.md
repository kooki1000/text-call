# text-call

A phone call made of typing. Your friend's screen rings, they answer, and you watch each other type as it happens, typos and second thoughts included.

<!-- Add a short clip of a call here. -->

## Features

<!-- List each feature once it works. -->

## How it works

<!-- How text gets from one phone to the other, and what the server does. A diagram helps. -->

## Built with

- React, TypeScript and Vite
- Bun and Socket.IO

## Running it

You need [Bun](https://bun.com), [mkcert](https://github.com/FiloSottile/mkcert), a computer to run the server, and two phones on the same Wi-Fi.

```sh
bun install
bun run cert    # once, and again if your computer's address changes
bun run build
bun run start
```

`bun run cert` also prints how to trust the certificate on a test phone. `bun run start` prints the address to open.

To work on the code, run `bun run dev` and open http://localhost:5173. Check it with `bun test` and `bun run typecheck`.

## Limitations

<!-- What it doesn't do, and why. -->

## Credits

Inspired by [Jiffcy](https://jiffcy.com/).
