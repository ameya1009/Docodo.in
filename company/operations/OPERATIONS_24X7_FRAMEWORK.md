# 24/7 Operations & Automation Framework

> **Honesty Rule:** A chat-based AI coding agent **does NOT run autonomously 24/7 in the background** between sessions. True 24/7 operation comes ONLY from real deployed services and scheduled jobs.

## 1. What ACTUALLY Runs 24/7 Automatically Today
| System | Schedule / Trigger | Owning Dept | What It Does |
| :--- | :--- | :--- | :--- |
| **Vercel Production (`www.docodo.in`)** | Continuous (24/7) | SRE (`018`) | Serves booking pages, dashboard, APIs, webhooks |
| **Vercel Cron (`/api/cron/reminders`)** | Daily `0 2 * * *` (07:30 IST) | CS (`025`) / Eng (`012`) | Sends morning reminder digest |
| **Razorpay & WhatsApp Webhooks** | Event-driven (24/7) | Backend (`012`) / Billing (`029`) | Verified HMAC intake, provisioning, DPDP `STOP` opt-out |
| **GitHub Actions CI (`.github/workflows/ci.yml`)** | On push / PR | QA (`019`) / SRE (`018`) | Runs `prisma generate`, `tsc`, `lint`, `vitest`, `npm audit`, `next build` |
| **Dependabot (`.github/dependabot.yml`)** | Weekly | Security (`016`) / SRE (`018`) | Opens npm & GitHub Actions update PRs |

## 2. What Runs On-Demand (Session-Triggered Only)
- Executive Board Meetings & Sprint Planning
- Department Code / Security / SEO Audits & Live Browser QA
- Senior Performance Reviews, Promotions, PIPs & Role Replacements
- Updating `/company/` documentation and backlog

## 3. How to Enable Real 24/7 Autonomous Loops Later (Zero Extra Cost When Ready)
1. **GitHub Actions Scheduled Workflows** (free tier): weekly `npm audit`, monthly dead-link/HTTP smoke check on `www.docodo.in`, automated Lighthouse/health ping.
2. **Oracle Free Tier Worker (`deploy/oracle-free-tier/`)**: Redis (shared rate limiting) + `n8n` + Python `automation/` pipeline (only deploy after 5–10 paying clinics justify ops maintenance).
3. **Antigravity `/automation` or Scheduled Triggers**: Optional founder-approved recurring digest reports — never auto-merge, never auto-send outreach without approval.

## 4. Strict Guardrail for Any 24/7 Automation
No automated job may ever: merge to `main`, change DNS/billing, send cold outreach without founder approval, fabricate metrics, or write destructive SQL.
