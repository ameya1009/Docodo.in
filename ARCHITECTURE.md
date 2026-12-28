# Architecture Overview — Docodo.in

> Production 3-tier booking, CRM, billing, and WhatsApp automation SaaS for local service businesses (`https://www.docodo.in`).

## Top-Level Repository Structure

- `frontend/` — Next.js 16 + React 19 + TypeScript application (Prisma 7, PostgreSQL, Supabase SSR, NextAuth v5, Razorpay, Resend, Zod v4, Zustand, Three.js, Vitest suite with 45 test files)
- `supabase/` — Supabase database configuration, SQL, and migrations
- `automation/` — Operational automation scripts
- `company/` — Lean Pre-Seed Company OS documentation, role charts, playbooks, and RACI
- `docs/` — Engineering, product, and compliance documentation
- `deploy/` — Deployment helpers and configuration
- `desktop-installer/` — Legacy Windows desktop installer artifacts (`*.bat`, `*.iss`, `*.bmp`, `*.ico`, `LICENSE.txt`) separated from the SaaS root
- `.github/` — GitHub Actions CI workflows and Dependabot dependency monitoring

## Runtime & Deployment Flow

```mermaid
flowchart LR
    U["Customer / Business Browser"] --> V["Vercel Edge (www.docodo.in)"]
    V --> N["Next.js 16 App (frontend/)"]
    N --> DB["PostgreSQL / Supabase (Prisma 7)"]
    N --> AUTH["NextAuth v5"]
    N --> PAY["Razorpay Billing & Webhooks"]
    N --> MSG["Resend / WhatsApp Automation"]
```

## Key Operational Files

- **Environment Template:** `.env.example`
- **Company Charter:** `COMPANY_CHARTER.md`
- **Security Policy:** [SECURITY.md](./SECURITY.md)
- **License:** [LICENSE](./LICENSE)
- **Dependency Monitoring:** [`.github/dependabot.yml`](./.github/dependabot.yml)
