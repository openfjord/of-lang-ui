# of-lang ui

The web app of `of-lang ui`: it draws a package of the OpenFjord modeling
language (of-lang) as a map, and edits its definitions and its stylesheets.

`of-lang ui`, a command of the [of-lang](https://github.com/openfjord/of-lang)
tool, serves this app and the API that it calls. A release of of-lang embeds a
release of this app in its binary, so a user of of-lang needs nothing from
this repository.

- [Views and stylesheets](docs/stylesheets.md) tell how the map draws a package.
- The API between the server and the app is an OpenAPI contract that of-lang
  holds, in `cli/api/ui.openapi.yaml`. The app's TypeScript types,
  `src/api/schema.gen.ts`, are generated from it.

## Develop

The app is React and TypeScript, built with Vite. It needs Node and
[pnpm](https://pnpm.io). Clone this repository next to of-lang, as the
OpenFjord workspace does, then:

```bash
pnpm install
pnpm dev
```

`pnpm dev` serves the app and passes `/api` to `of-lang ui` on port 7070. Run
`of-lang ui --no-window` in a package beside it.

| Command | Does |
|---|---|
| `pnpm lint` | lints the code, with types |
| `pnpm typecheck` | checks the types |
| `pnpm test` | runs the tests |
| `pnpm build` | builds the app into `dist/` |
| `pnpm gen:api` | generates `src/api/schema.gen.ts` from the contract in `../of-lang` |

To try the app in an `of-lang` binary, build of-lang with
`scripts/embed_ui.sh` in the of-lang repository: it builds this app and embeds
it.

## Release

A tag `vX.Y.Z` publishes a GitHub release with the built app,
`of-lang-ui_X.Y.Z.tar.gz`. A release of of-lang names the release of this app
that it embeds.

## License

Apache License 2.0. See [LICENSE](LICENSE).
