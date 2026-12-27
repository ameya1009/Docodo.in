# Technical Architecture (`ARCHITECTURE.md`)

**Last Updated:** 2026-12-26 (Sprint 2 hardening on `chore/sprint-1-integrity-security`)

## Verified Stack (`frontend/package.json` & `package-lock.json`)
- **Framework:** Next.js `16.5.3`, React `19.2.3`, TypeScript `5`, Tailwind CSS `3.4.19`
- **Validation & Auth:** Zod `4.4.3`, `next-auth@5.0.0-beta.32` (JWT Credentials only)
- **Database:** PostgreSQL (Supabase), `pg@8.22.0`, `prisma@7.10.1`, `@prisma/client@7.9.1`, `@prisma/adapter-pg@7.9.1`
- **Security Overrides (`c9963ca`):** `effect@^3.22.6` (resolved `3.22.6`), `mysql2@^3.27.0` (resolved `3.27.0`) -> `npm audit --omit=dev` = **`0` vulnerabilities**
- **Note on Prisma 8:** `prisma@8.0.1` is a rewritten CLI (`@prisma/orm-postgres`, `@prisma/composer`), while `@prisma/client` and `@prisma/adapter-pg` remain at `latest: 7.10.1`. Do not bump `prisma` alone to `8.0.1`.
- **Payments & Messaging:** Razorpay `2.9.8` (SaaS only; appointment payments blocked under RBI PA guard in `create-order/route.ts:52-63`), Resend `6.18.1`, Meta WhatsApp Cloud API, Telegram takeover alerts
- **AI Cascade:** `@google/generative-ai` + multi-provider fallback (`ai-engine.ts`) with heuristic fallback
- **Testing:** Vitest `4.1.10` (`42` test files, `419` tests passing)

## Hosting, CI/CD & Known Boundaries
- **Vercel (Hobby):** Root directory `frontend/`. Dual `vercel.json` files exist (root + `frontend/`); both use daily cron `"0 2 * * *"` for `/api/cron/reminders`.
- **GitHub Actions (`.github/workflows/ci.yml`):** Node 20, `npm ci`, `prisma generate`, `npm audit --omit=dev --audit-level=high`, `tsc --noEmit`, `npm run lint`, `vitest run --maxWorkers=2`, `next build`. Triggers on `main`, `feature/*`, `chore/*`. Missing Playwright E2E in CI.
- **Dependabot (`.github/dependabot.yml`):** Weekly for `/frontend` npm and `/` GitHub Actions.
- **Trust Boundaries & Single Points of Failure:**
  - Single Supabase Postgres instance; `Pool({ max: 10 })` per lambda (`frontend/src/lib/prisma.ts:47-51`).
  - Dual migration drift: `1` Prisma migration (`frontend/prisma/migrations/20260824000000_init_postgresql`) vs `8` Supabase SQL migrations (`supabase/migrations/`).
    - **Single-Source-of-Truth Decision (`DOC-204`):** `frontend/prisma/schema.prisma` + Prisma Migrate (`frontend/prisma/migrations/`) is the authoritative schema source of truth for application tables, relations, and indexes. `supabase/migrations/` is reserved **strictly** for Supabase-specific infrastructure that Prisma does not manage natively (RLS policies, Postgres extensions, auth triggers, storage buckets). New table/column changes must land in `frontend/prisma/schema.prisma` with a matching Prisma migration first; existing historical Supabase SQL files are preserved as read-only history (no destructive DB changes).
  - TLS verification (`DOC-201`): `frontend/src/lib/prisma.ts` defaults to `rejectUnauthorized: true` for cloud Postgres (`DATABASE_SSL_REJECT_UNAUTHORIZED === "false"` is the explicit opt-out only).
  - Silent PostgREST fallback proxy returns `[]` / `0` / `null` for unimplemented methods (`frontend/src/lib/prisma.ts:95-115`).
  - In-memory rate-limit fallback when `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` are unset.
  - Host inconsistency: `metadata.ts:7` uses `https://www.docodo.in`; `auth.ts:13-18` & `auth.config.ts:26-30` force apex `https://docodo.in`.

## Existing Security Architecture Docs
See [docs/security/SECURITY_ARCHITECTURE.md](../../docs/security/SECURITY_ARCHITECTURE.md) and [docs/security/INCIDENT_RESPONSE_PLAN.md](../../docs/security/INCIDENT_RESPONSE_PLAN.md).
