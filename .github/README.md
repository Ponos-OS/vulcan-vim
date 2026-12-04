# Vulcan Vim

A browser puzzle game that teaches Vim. You are a blinking cursor crossing the solar system, collecting keys and fixing the text world the Glitch is overwriting.

## Develop

Requires Node 24 and pnpm 11.

```sh
pnpm install
pnpm dev
```

| Script        | What it does                                       |
| ------------- | -------------------------------------------------- |
| `pnpm test`   | Runs the unit and integration tests                |
| `pnpm lint`   | Lints with oxlint                                  |
| `pnpm format` | Formats with oxfmt                                 |
| `pnpm build`  | Typechecks, then builds the static site to `dist/` |
| `pnpm size`   | Checks the gzipped JS budget (60 kB)               |

Ads are off unless `VITE_ADSENSE_CLIENT` and `VITE_ADSENSE_SLOT` are set at build time. The deploy workflow reads them from the `ADSENSE_CLIENT` and `ADSENSE_SLOT` repository variables.

Releases are cut by semantic-release from conventional commits. Each release is deployed to GitHub Pages.

## License

[PolyForm Noncommercial 1.0.0](../LICENSE). You may use and modify the code for noncommercial purposes only.
