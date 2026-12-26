# Working in this repo

Ringtype is a web app for calls made of typing. Read [docs/technical.md](docs/technical.md) and [docs/ui.md](docs/ui.md) before changing how it works or looks.

- Build the UI from Astryx components (`@astryxdesign/core`). Check what exists before writing your own.
- Style with StyleX only: `stylex.create` with `stylex.props`, or `xstyle` on Astryx components. No `style` or `className` props and no new CSS files.
- Use Astryx tokens (`@astryxdesign/core/theme/tokens.stylex`) for colors, spacing and corners. Their values are in `app/src/theme.ts`.
- Use Bun, not Node or npm.
- Run `bun run check` before committing.
