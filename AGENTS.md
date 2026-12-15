# AGENTS.md

How to work in this repository: the web app of `of-lang ui`.

## What this is

The app draws a package of of-lang as a map, and edits it. The server is
not here: the command `of-lang ui` serves the app and its API.

This repository stands alone. Nothing in it reads, names or links to another
repository: it builds and tests with what it holds.

| Path | Holds |
|---|---|
| `src/` | The app: React and TypeScript |
| `src/map/` | Laying out and drawing the map |
| `api/ui.openapi.yaml` | The API contract, a copy of the server's |
| `src/api/schema.gen.ts` | Types generated from the API contract; never edit it by hand |
| `docs/stylesheets.md` | How the app draws views and stylesheets; their format is in the reference of the language |

## The API contract

`api/ui.openapi.yaml` is a copy of the contract of the server, and the
server's comes first. When the API changes, put the new contract in its
place, unchanged, then run `pnpm gen:api` and change the app.

## Every change

1. **Docs.** When the format of stylesheets changes, change
   `docs/stylesheets.md`, after the reference of the language.
2. **Checks.** All of these must pass before you commit:

   ```bash
   pnpm lint && pnpm typecheck && pnpm test && pnpm build
   ```

## What publishes

- A push to `main` runs the checks. It publishes nothing.
- A tag `vX.Y.Z` publishes a GitHub release with the built app.
