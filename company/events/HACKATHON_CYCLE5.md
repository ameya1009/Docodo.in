# Docodo — Internal Company Hackathon (Cycle 5)

**Host:** Human Founder / CEO  
**Theme:** *"Solve ONE real clinic or Docodo reliability problem in 1 weekend — zero fluff, zero premature bloat."*  
**Open to:** Every employee across Docodo's roster (active pods & deferred scale roles).

## Official Prizes (Set by Founder)
1. **1st Prize:** Holiday + dedicated research time to study tech seminar logs, SaaS post-mortems, and top scheduling/clinic companies worldwide.
2. **2nd Prize:** Dedicated time to build and ship their dream idea / project.
3. **3rd Prize:** Direct mentorship & working session with C-Level executives.

---

## Submitted Pitches (Grounded Strictly in Docodo's Real Codebase & Market)

| Pitch # | Employee (ID) | Idea | Problem Solved | Effort |
| :-: | :--- | :--- | :--- | :--- |
| **1** | **Lead Live QA** (`DOC-EMP-020`) | **"Booking Health Check" 1-Command Smoke Suite** | Every PR merge currently checks mocked unit tests (`484/484`) — no real browser clicks `/book/demo-clinic` → picks a slot → validates mobile `375px` layout automatically in CI. | 1 weekend (Playwright in GitHub Actions) |
| **2** | **White-Glove CS** (`DOC-EMP-025`) | **WhatsApp Quick-Reply `Confirm / Reschedule` Buttons** | ProductHunt users love interactive WhatsApp confirmation buttons over plain text reminders — patients tap once instead of typing or calling the desk. | 1–2 weeks (after Meta WABA approval) |
| **3** | **Principal AppSec** (`DOC-EMP-016`) | **Automated Pre-Commit Secret & History Guard (`gitleaks` CI)** | Historical commit `2874e1f` leaked Razorpay live keys into git history. Adding a fast `gitleaks` GitHub Actions step blocks accidental future secret commits automatically. | 1 hour (zero cost) |
| **4** | **Sales Enablement** (`DOC-EMP-024`) | **30-Second Offline Desk QR + Live Visit Tracker** | During Pune clinic visits, weak indoor mobile signal slows demos. A printable A5 card + clean `company/sales/visit-log.csv` tracks Mom Test outcomes (`problem · demo · trial · booking · paid`) cleanly. | 2 hours (zero cost) |
| **5** | **DB & SRE** (`DOC-EMP-015` / `018`) | **Single-Source Prisma Migration Baseline (14 → 41 Tables)** | `frontend/prisma/migrations/` only has 14 tables while `supabase/migrations/` has 41 — a fresh `prisma migrate deploy` fails. Baselines all 41 tables cleanly. | 1 weekend |
| **6** | **Finance Controller** (`DOC-EMP-026`) | **Sequential DB Bill-of-Supply Numbering** | `invoice-email-service.ts` currently uses a random 4-digit suffix (`Math.random()`). Replacing it with a PostgreSQL sequence guarantees audit-clean sequential receipt numbers. | 3 hours |
| **7** | **Head of AI** (`DOC-EMP-027`) | **Deterministic Marathi/Hindi/English FAQ Pack (Zero LLM Cost)** | Answering "clinic timings / location / consultation fee" with deterministic templates before calling Groq/Gemini saves API cost, prevents hallucinations, and eliminates latency. | 1 day |
| **8** | **Support Content / SEO** (`DOC-EMP-023`) | **"Top 5 Questions Pune Clinics Actually Ask" Post-Visit Guide** | Wait for the 20 clinic visits first, then turn the exact repeated real objections into 5 plain-language FAQ pages backed by Keyword Planner volume. | Post-visit |

---

## Honest Judging Rubric (100 pts)
- **Real Problem Impact (35 pts):** Solves a verified risk or clinic-visit blocker right now.
- **Zero-Cost / Low Effort (25 pts):** Ships on free/existing stack with minimal maintenance.
- **Matches Docodo's Current Stage (25 pts):** Helps reach 10 paying clinics or protects live data/payments today (no premature bloat).
- **Evidence & Measurability (15 pts):** Clear pass/fail proof.

## Final Standings & Winners

| Rank | Winner | Pitch | Score | Breakdown (Impact/Cost/Stage/Evidence) | Prize Awarded |
| :-: | :--- | :--- | :-: | :---: | :--- |
| **🥇 1st** | **Principal AppSec** (`DOC-EMP-016`) | **`gitleaks` CI Secret Gate** | **93/100** | `34 + 25 + 20 + 14` | **Holiday + Tech Seminar / SaaS Research Sprint** *(prevents repeat of `2874e1f` key leak in 1 hour at ₹0 cost)* |
| **🥈 2nd** | **Lead Live QA** (`DOC-EMP-020`) | **CI Playwright Mobile/Booking Smoke Suite** | **89/100** | `31 + 22 + 22 + 14` | **Dream Idea Build Slot** *(catches broken `/book/demo-clinic` & mobile regressions before doctors see them)* |
| **🥉 3rd** | **Sales Enablement** (`DOC-EMP-024`) | **Offline Desk QR + Mom Test Visit Log CSV** | **85/100** | `30 + 25 + 25 + 5` *(needs live clinic data)* | **C-Level Mentorship & Strategy Session** *(directly unlocks the next 20 Pune clinic visits)* |

### Honorable Mentions (Queued Behind Winners)
- **#4 — `DOC-EMP-026` (Sequential Receipt Numbers):** 82/100 (clean finance upgrade, low effort).
- **#5 — `DOC-EMP-015` (41-Table Prisma Migration Baseline):** 80/100 (high technical value, 1-weekend effort).
- **#6 — `DOC-EMP-027` (Zero-LLM Clinic FAQ Templates):** 78/100 (good margin saver post-first 5 clinics).
- **#7 — `DOC-EMP-025` (WhatsApp Quick-Reply Buttons):** 75/100 (strong ProductHunt-backed idea, blocked on live Meta WABA onboarding).
- **#8 — `DOC-EMP-023` (Post-Visit FAQ Content):** 66/100 (smart to wait until 20 visits finish).
