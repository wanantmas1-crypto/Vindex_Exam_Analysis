# Vindex Exam Analysis - Runbook

## Stack
- Next.js (App Router), TypeScript, Tailwind, Prisma/Postgres
- Deploy: Vercel + Prisma Postgres

## Local setup
1. `npm install`
2. Copy `.env.example` to `.env` and set:
   - `DATABASE_URL`
   - `AUTH_SECRET`
   - `NEXT_PUBLIC_APP_URL`
3. `npx prisma generate`
4. `npx prisma db push` (or run migrations in production)
5. `npm run dev`

## Production deploy checklist
- Set Vercel env vars: `DATABASE_URL`, `AUTH_SECRET`, `NEXT_PUBLIC_APP_URL`.
- Run `npx prisma db push`/migrate against production DB on schema changes (includes `AuditLog`).
- Verify login, imports, mark entry, report PDF, parent portal.

## Import templates
Download ready XLSX/CSV templates from the UI or:
- `/api/import/templates/learners?format=xlsx`
- `/api/import/templates/guardians?format=xlsx`
- `/api/import/templates/classes?format=xlsx`
- `/api/import/templates/areas?format=xlsx`
- `/api/import/templates/enrolments?format=xlsx`

Import flow: Preview (dry run) -> review row status/errors -> Download error report CSV -> Import now.

## RBAC/Audit
- Admin-only: setup, imports, exports, staff/guardian management, exam publish/lock/send.
- Teacher: assigned mark entry/comments where permitted.
- Key mutations write to `AuditLog`.

## Tests/CI
- `npm test` runs node tests in `tests/*.test.mjs`.
- CI: `.github/workflows/ci.yml` runs install, prisma generate, tests, build.
