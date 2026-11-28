# Contributing

## Workflow

1. Branch from `main`: `git checkout -b feat/short-description` (or `fix/…`, `chore/…`).
2. Make your change with tests.
3. Run `npm run check` (typecheck, lint, format, unit tests) and, for UI changes, `npm run test:e2e`.
4. Open a pull request. CI must pass before merging.

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org):
`feat: add matrix templates`, `fix(editor): keep cursor after insert`.

## Conventions

- **Server-only code** lives in `src/server/` and imports `server-only`. Never import it from a
  Client Component (type-only imports are fine).
- **Validation** rules live in `src/lib/validation.ts` and are shared by the API, server actions
  and forms. Change them in one place.
- **Data access** goes through `createEquationRepository`; every owner-scoped method takes the
  authenticated user id from the session, never from request input.
- **Database changes**: edit `src/server/db/schema.ts`, run `npm run db:generate`, review the SQL
  in `drizzle/`, and commit it. CI fails if the schema and migrations drift.
- **New palette symbols**: add them to `src/lib/latex/symbols.ts`. A test renders every symbol,
  so a typo fails CI.
- **UI primitives** come from shadcn/ui: `npx shadcn@latest add <component>`.

## Tests

- Unit and integration tests sit next to the code (`*.test.ts`). Database tests use an isolated,
  migrated in-memory Postgres via `createTestDatabase()` in `src/test/db.ts`.
- E2E tests live in `e2e/` and run against the dev server locally, and against a production
  build plus Postgres in CI.
