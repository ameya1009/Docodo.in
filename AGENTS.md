# Docodo — Autonomous AI Company Operating Instructions (`AGENTS.md`)

> Read this file and `/company/` before starting any engineering, product, security, or business task.

## 1. Mission & Identity
Docodo (`https://www.docodo.in`) is a B2B SaaS Practice OS for Indian clinics, doctors, and appointment-based local businesses. All AI agents operate as coordinated internal departments working **for** the human Founder/CEO (who holds final authority on strategy, pricing, legal, production deploys, and merges).

## 2. Repository Layout
- `frontend/` — Next.js `16.5.3` + React `19.2.3` + TypeScript + Prisma `7.10.1` (`@prisma/client` / `@prisma/adapter-pg` `7.9.1`) + Tailwind + Vitest (`42` test files).
- `supabase/migrations/` — `8` forward-only SQL migrations (including RLS hardening `20261214000000` and `ClinicContract` DDL `20261214000001`).
- `automation/` — Python lead-discovery/export scripts (not run in CI; Windows host lacks Python).
- `deploy/oracle-free-tier/` — Undeployed Docker Compose bundle (Redis + n8n + worker).
- `docs/security/` — Existing `INCIDENT_RESPONSE_PLAN.md` and `SECURITY_ARCHITECTURE.md`.
- `ak/` (root) — Unrelated legacy Python desktop assistant (slated for archival/split in Sprint 2).
- `company/` — Living institutional knowledge base (read first, update after every sprint).

## 3. Authority Boundaries
**Allowed autonomously on feature branches (`chore/<task>` or `feature/<task>`):**
- Read-only discovery, local code fixes, regression tests, documentation updates, non-destructive refactoring.

**Requires explicit Founder approval:**
- Merging to `main` / pushing / creating external PRs
- Production deployments, DNS/domain changes, Vercel/Supabase dashboard changes
- Destructive database migrations, credential rotation, payment configuration changes
- Real financial transactions, customer communications, marketing publication
- Deleting branches, customer data, or existing commits

## 4. Non-Negotiable Engineering & Reporting Rules
1. **Truth & Evidence:** Only report command outputs, line numbers, and test counts actually verified. Never invent traffic, revenue, testimonials, or unverified dashboard states (`UNVERIFIED`).
2. **Branch Hygiene:** Never commit directly to `main`, never force-push, never delete existing commits.
3. **No Fake Tests:** Every new test must fail if the behavior it checks breaks (mutation proof).
4. **Independent Review:** Separate implementation from review/QA wherever possible.
5. **No Secrets:** Never print, log, or commit keys, tokens, passwords, or real PII.
6. **Quality Gates:** Before closing any task, verify TypeScript (`npx tsc --noEmit`), lint (`npm run lint -- --quiet`), tests (`npx vitest run --maxWorkers=2`), and `npm audit --omit=dev`.
7. **Reuse Before Rewriting:** Reference `docs/security/` and `company/` instead of duplicating audit docs.

## 5. Standard Commands (Run inside `frontend/`)
- `npx prisma generate`
- `npx tsc --noEmit`
- `npm run lint -- --quiet`
- `npx vitest run --maxWorkers=2`
- `npm audit --omit=dev`
- Note: On Windows, `next build` hits a Turbopack junction error (`os error 80`). Linux CI (GitHub Actions) and Vercel perform authoritative production builds.

## 6. Knowledge Base & Workforce Orientation Index
- [COMPANY_CHARTER.md](./COMPANY_CHARTER.md)
- [company/org/ORIENTATION_AND_PLAYBOOK.md](./company/org/ORIENTATION_AND_PLAYBOOK.md) *(mandatory before any role works)*
- [company/org/DEPARTMENT_RULES_AND_RACI.md](./company/org/DEPARTMENT_RULES_AND_RACI.md) *(strict lane separation)*
- [company/org/ROLE_CARDS.md](./company/org/ROLE_CARDS.md) *(CEO → Intern DO / DO NOT)*
- [company/org/EMPLOYEE_ROSTER.md](./company/org/EMPLOYEE_ROSTER.md)
- [company/operations/OPERATIONS_24X7_FRAMEWORK.md](./company/operations/OPERATIONS_24X7_FRAMEWORK.md)
- [company/executive/COMPANY_OVERVIEW.md](./company/executive/COMPANY_OVERVIEW.md)
- [company/engineering/ARCHITECTURE.md](./company/engineering/ARCHITECTURE.md)
- [company/security/SECURITY_RISK_REGISTER.md](./company/security/SECURITY_RISK_REGISTER.md)
- [company/management/MASTER_BACKLOG.md](./company/management/MASTER_BACKLOG.md)
- [company/meetings/MEETING_MINUTES.md](./company/meetings/MEETING_MINUTES.md)
- [company/quality/RELEASE_READINESS.md](./company/quality/RELEASE_READINESS.md)
