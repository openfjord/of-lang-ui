# of-lang ui

The web app of `of-lang ui`: it draws a package of the OpenFjord modeling
language (of-lang) as a map, and edits its definitions, its views and its
stylesheets. `of-lang ui`, a command of the `of-lang` tool, serves this app
and the API that it calls.

- [Views and stylesheets](docs/stylesheets.md) tell how the map draws a package.
- The API between the server and the app is an OpenAPI contract,
  [`api/ui.openapi.yaml`](api/ui.openapi.yaml). The app's TypeScript types,
  `src/api/schema.gen.ts`, are generated from it.

## Develop

The app is React and TypeScript, built with Vite. It needs Node and
[pnpm](https://pnpm.io):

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
| `pnpm gen:api` | generates `src/api/schema.gen.ts` from `api/ui.openapi.yaml` |

## Release

A tag `vX.Y.Z` publishes a GitHub release with the built app,
`of-lang-ui_X.Y.Z.tar.gz`, and its checksum.

## License

Apache License 2.0. See [LICENSE](LICENSE).
