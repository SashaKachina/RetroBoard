# AGENTS.md

## Project Mission

QA Retro Board is a small SaaS-like web application for rare retrospectives with a functional QA team. The facilitator creates a board, shares a participant link, collects cards in three QA-specific columns, runs a brainstorming timer, gathers optional anonymous structured feedback, exports a PDF/PNG report, and marks the retro completed.

This is not Jira, a generic Scrum board, or an enterprise workspace. Keep the MVP simple, fast to understand, and optimized for 5-10 participants.

## Current Architecture

The project is feature-based and intentionally modular:

- `src/app`: Next.js App Router pages and thin API route handlers.
- `src/components`: shared layout and shadcn/ui-style primitives.
- `src/shared/lib`: technical helpers with no feature imports.
- `src/features/analytics`: typed privacy-safe analytics.
- `src/features/board`: board API client, hooks, model, schemas, selectors, board UI, participant cookie.
- `src/features/cards`: card composer, card item, action menu, edit/delete dialogs, empty state.
- `src/features/timer`: pure timer model, visible timer hook, timer panel, server command handler.
- `src/features/feedback`: feedback draft model, feedback hook, page UI and page states.
- `src/features/export`: PDF/PNG report layouts and export service.
- `src/features/storage`: `RetroRepository` contract, SQLite connection, SQLite repository, row mappers.
- `tests`: `node:test` unit/repository tests and Playwright E2E scenarios.

Read these docs before larger changes:

- `docs/ARCHITECTURE.md`
- `docs/MODULES.md`
- `docs/DEVELOPMENT.md`

## Development Workflow

Prefer small vertical changes:

1. Find the owning feature in `docs/MODULES.md`.
2. Change the closest model, hook, component, server helper, or repository method.
3. Keep route handlers thin.
4. Keep UI free of storage and raw analytics calls.
5. Add or update focused tests when behavior changes.
6. Run available checks before final delivery.

Use `rg` first for code search.

## Commands

Package scripts when package manager is available:

- Install: `pnpm install`
- Dev: `pnpm run dev`
- Build: `pnpm run build`
- Typecheck: `pnpm run typecheck`
- Lint: `pnpm run lint`
- Unit tests: `pnpm run test`
- E2E Chromium: `pnpm run test:e2e`
- E2E all browsers: `pnpm run test:e2e:all`
- Format check: `pnpm run format`
- Dead code check: `pnpm run deadcode`
- Dependency audit: `pnpm audit`
- Feature verification: `pnpm run verify:feature`
- Release verification: `pnpm run verify:release`

`pnpm-lock.yaml` is the dependency source of truth. If dependencies are already installed and pnpm is unavailable, npm may be used only to run existing scripts, not to install or update dependencies.

Direct checks when dependencies are already installed:

```bash
rm -rf .next/types .next/dev/types
./node_modules/.bin/next typegen
./node_modules/.bin/tsc --noEmit
./node_modules/.bin/eslint .
node --experimental-strip-types --loader ./scripts/ts-alias-loader.mjs --test tests/*.test.ts
```

Node 22.15+ is required because the MVP uses built-in `node:sqlite`; Node 24 is recommended. Dev/build scripts use Webpack and the official SWC WASM fallback.

## Code Style

- Strict TypeScript. Avoid `any` unless there is a real integration boundary and a comment explains it.
- Keep components small and named by responsibility.
- Use domain types from `src/features/*/model`.
- Keep pure logic in model/server helpers rather than inside UI or route handlers.
- Do not leave dead code, fake features, or TODO-driven hidden behavior.
- Do not hardcode secrets. Public analytics env vars go through `.env.local`.
- Prefer MVP clarity over premature generic abstractions.

## Module Boundaries

- UI components must not call SQLite, `localStorage`, `sessionStorage`, or persistence APIs directly.
- UI components must not call `posthog.capture` directly.
- Client code should reach the backend through feature API clients and hooks.
- API route handlers may import `getRetroRepository`, schemas, server helpers, and response helpers.
- `src/shared` must not import `src/features`.
- Storage implementation details stay in `src/features/storage`.

## Analytics Rules

- Event names live in `src/features/analytics/events.ts`.
- Payload contracts live in `src/features/analytics/types.ts`.
- Only `safeCapture` may send analytics.
- `posthog.capture` must not appear outside analytics internals.
- Sanitization must remove suspicious keys such as `text`, `answer`, `email`, `name`, `author`, and `content`.
- Analytics failures must never block user flows or show a toast.
- Allowed payloads are counts, ids, durations, booleans, columns, formats, roles, and safe error metadata.
- Never send card text, feedback answers, names, emails, or sensitive retro content.

## Storage Rules

- Access data only through `RetroRepository` or feature API clients.
- Repository methods should normalize storage errors and keep messages safe.
- Preserve user-entered drafts on failed saves when practical.
- SQLite is an MVP implementation detail; keep the repository boundary replaceable.
- Keep SQLite row mapping in `sqlite-mappers.ts`.
- Keep schema/connection setup in `db/connection.ts`.

## UI Rules

- Use shadcn/ui-style primitives from `src/components/ui` first.
- Use lucide-react icons inside buttons when an icon exists.
- Controls must be accessible, keyboard-focusable, and have clear disabled states.
- Keep spacing, radii, typography, hover, and focus states consistent.
- Do not add marketing pages or enterprise workspace UI unless explicitly requested.
- Export layouts must remain separate stable report layouts, not copies of live board internals.

## Testing Rules

Run lint, typecheck, unit tests, and build before final delivery when the environment supports it. For browser-impacting UI changes, also run or manually verify the relevant Playwright flow.

Critical scenarios:

- Create board flow.
- Card create, edit, delete, and move.
- Timer start, pause, resume, reset, and completed state.
- Feedback form creation, open, submission.
- PDF and PNG export.
- Completed retro state.
- Analytics wrapper without PostHog key.

Final privacy/architecture search:

```bash
rg "posthog\\.capture|localStorage|sessionStorage|node:sqlite|getDatabase\\(|DatabaseSync" src -g '*.ts' -g '*.tsx'
rg "text:|answer:|email:|name:|author:|content:" src/features/analytics src/features/board src/features/feedback -g '*.ts' -g '*.tsx'
```

## Future Roadmap Constraints

Keep paths open for future auth, team workspaces, production database, realtime sync, voting, reactions, templates, Jira/Confluence exports, and integrations. Do not implement those features unless explicitly requested.

When adding integrations later, preserve analytics privacy and repository boundaries.
