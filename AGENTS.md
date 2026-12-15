# AGENTS.md

How to work in this repository: the web app of `of-lang ui`.

## What this is

The app draws a package of of-lang as a map, and edits it. The server is
not here: `of-lang ui` in the of-lang repository serves the app and its API.

| Path | Holds |
|---|---|
| `src/` | The app: React and TypeScript |
| `src/map/` | Laying out and drawing the map |
| `src/api/schema.gen.ts` | Types generated from the API contract; never edit it by hand |
| `docs/stylesheets.md` | How the app draws views and stylesheets; their format is in of-lang's `language/reference/view.md` |

## The API contract

The contract is `cli/api/ui.openapi.yaml` in of-lang, and it comes first. To
change the API, change the contract and the server in of-lang, then run
`pnpm gen:api` here and change the app.

## Every change

1. **Docs.** When the format of stylesheets changes, change
   `docs/stylesheets.md`, after the reference in of-lang.
2. **Checks.** All of these must pass before you commit:

   ```bash
   pnpm lint && pnpm typecheck && pnpm test && pnpm build
   ```

## What publishes

- A push to `main` runs the checks. It publishes nothing.
- A tag `vX.Y.Z` publishes a GitHub release with the built app. of-lang
  embeds it only once a release of of-lang names that version.
