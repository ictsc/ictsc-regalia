# Frontend development

The frontend is a pnpm workspace containing two Nuxt 4 / Vue / TypeScript SPAs.

## Commands (from frontend/)

- `pnpm install --frozen-lockfile`: install and prepare Nuxt types.
- `pnpm build`: check API types and generate both static SPAs.
- `pnpm ci:test`: run Vitest tests across API, UI, and both applications.
- `pnpm ci:lint`: typecheck, ESLint, and Prettier checks.
- `pnpm e2e`: contestant and admin Chromium tests with mocked APIs.
- `pnpm story` / `pnpm story:build`: Vue Storybook (output `packages/ui/storybook-static/`, deployed per PR by Cloudflare Pages).
- `pnpm --filter @ictsc/competition dev`: localhost:3000.
- `pnpm --filter @ictsc/admin dev`: localhost:3001/admin/.
- This machine's combined live preview serves contestant at `100.96.0.22:3000/` and admin at `100.96.0.22:3000/admin/` through `backend/compose.live-preview.yaml`; see `frontend/README.md`.

## Architecture

- `packages/api/`: generated OpenAPI types, typed REST client, ApiError, mappers, SSE.
- `packages/layout-check/`: Playwright check that rendered pages keep to a declared layout; knows nothing of the score server. Its declaration for these apps is `e2e/support/grid.ts`.
- `../docs/design/`: `DESIGN.md` (the look of both sites, self-contained so another agent can rebuild it) and its `AGENTS.md`. They are written for plain HTML/CSS; when a style here changes, change them too.
- `packages/ui/`: copied design assets and shared Vue components; no dependency on reference directories.
- `packages/contestant/nuxt/` and `packages/admin/nuxt/`: Nuxt source directories.
- Use Nuxt `pages/` routing, Vue composables and middleware, not React or TanStack routes.
- Both apps use `ssr: false`; deployment artifacts are `.output/public/`.

## Contracts and conventions

- `backend/openapi.json` is canonical. Run `task generate` at repository root after contract changes and include generated Go and TypeScript outputs.
- Public API is REST under `/api/v1`; no Connect RPC or Protocol Buffers.
- All REST requests use `@ictsc/api` with credentials enabled.
- Proxy `/api` unchanged to localhost:8080 by default. The combined live preview sets `ICTSC_API_PROXY_TARGET=http://api:8080` inside Docker; never prepend the admin base path or strip `/api`.
- Contestant SSE streams open only while the tab is visible (`useVisibleStream`) and close on unmount. Do not add polling or refetch intervals.
- Nuxt AsyncData is shallow by default: replace the root object or use `deep: true` when updating nested SSE state.
- Convert snake_case only at mapper / feature boundaries.
- Draft storage must be scoped to contestant, team, and problem; do not migrate unowned legacy drafts.
- Team colors must be selected from the contract palette and edited only through admin APIs.
