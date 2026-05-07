# sforms monorepo

This repository contains the `@webling/sform` React component library and a Next.js application used to develop and manually test it.

## Packages

| Package | Path | Description |
|---|---|---|
| [`@webling/sform`](./main) | `main/` | Published npm library |
| `sforms-test` | `sforms-test/` | Next.js dev/test app |

## `@webling/sform`

A React component library for securing web forms against bots, scrapers, spammers, and programmatic submissions.

**Install**

```bash
pnpm add @webling/sform
```

**Peer dependencies**

```bash
pnpm add react react-dom
```

React 19 is required.

**Import styles**

```tsx
import "@webling/sform/styles";
```

## `sforms-test`

A Next.js 16 application that consumes `@webling/sform` via a pnpm workspace link. Use it to manually exercise components during development. It is never published or deployed.

## Development

```bash
pnpm install          # install all workspace dependencies
pnpm build            # build @webling/sform (Rollup)
pnpm test             # run the library unit tests (Vitest)
pnpm dev              # build the library then start the Next.js dev server
```

All commands run from the repo root.

## Repository structure

```
sforms-monorepo/
  main/               # @webling/sform library source
    src/
      index.ts        # public package entry point
      types.ts        # shared types
      context/        # React contexts
      hooks/          # reusable logic
      utils/          # pure utility functions
      ui/             # components
    dist/             # build output (gitignored)
  sforms-test/        # Next.js manual testing app
    app/              # Next.js App Router pages and layouts
```