# Lean SaaS RACI Matrix (Reorganized by Real-World Standards)

**Legend:** `R` = Responsible (does the work) · `A` = Accountable (approves) · `C` = Consulted · `I` = Informed · `—` = **Forbidden**

| Core SaaS Lifecycle Activity | Founder / CEO | Pod 1: Discovery & CS | Pod 2: Eng / DB / SRE | Pod 3: Security / QA / Audit | Pod 4: Enablement (Sales/Mktg/Fin) |
| :--- | :-: | :-: | :-: | :-: | :-: |
| **Customer Discovery & First 20 Clinic Visits** | **A/R** | C (playbook/checklist) | I | I | C (notes only) |
| **Pricing, Non-GST Bill of Supply & Budgets** | **A** | C | C (impl only) | C | **R** (`026`) |
| **Product Scope & Prioritization (from visit feedback)** | **A** | **R** (`003`/`021`) | C | I | C |
| **Feature & Bug Implementation** | I | C | **A/R** | C | — |
| **Database Migrations, RLS & Billing Integrity** | **A** (prod) | — | **R** | **C/Veto** (`006`/`010`) | — |
| **QA, Mutation Tests & Live Browser Checks** | I | C | C | **A/R** (`019`/`020`) | I |
| **CI/CD, `.env.example` & Uptime** | **A** (dashboards) | — | **A/R** (`018`) | C | — |
| **Support Posts, SEO & Keyword Research** | **A** (publish) | C | C (tags only) | C (no fake claims) | **R** (`023`) |
| **Opt-In Outreach Scripts & Visit Logging** | **A** (send) | C | — | C (opt-in/DPDP) | **R** (`024`) |
| **White-Glove Clinic Onboarding & Retention** | C | **A/R** (`025`) | C (bugs only) | I | I |
| **Independent Truth & Release Audit** | I | I | I | **A/R** (`010`) | I |

## Real-World Stage Rule (No Premature Enterprise Roles)
- **Engineering** builds only what fixes verified bugs or customer-reported clinic friction.
- **Sales Enablement & Marketing** prepare scripts/posts/keyword checks — **never** edit backend code, send unsolicited messages, or publish fake stats.
- **Security, QA & Audit** never approve their own code and keep **veto power** over unverified claims or risky payment/auth changes.
- **Founder** retains 100% ownership of clinic visits, opt-in relationships, merges to `main`, and external dashboards.
