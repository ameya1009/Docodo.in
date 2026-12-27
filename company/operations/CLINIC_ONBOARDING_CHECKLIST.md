# 1-Page Clinic Onboarding & Go-Live Checklist

**Owner:** Customer Success Lead (`DOC-EMP-025`) → **Reviewed by:** COO (`DOC-EMP-005`)  
**Status:** `READY FOR USE` *(Strictly matches deployed code.)*

## Day 0 — Setup (15 Minutes)
- [ ] Clinic account created & email verified (`/auth/signup`).
- [ ] Trial/plan active: **14 days, up to 50 bookings (`₹0`)**, then **Starter `₹1,499/mo`** or **Growth `₹3,499/mo`**.
- [ ] Services, fees, slot durations, and canonical `MON–SUN` working hours entered.
- [ ] Direct Clinic UPI ID / Pay-at-Venue confirmed (no Razorpay appointment collection).
- [ ] Printable desk QR standee generated at `/tools/qr-standee`, printed, and **scanned with a phone** to confirm it opens the live `/book/<slug>` (or WhatsApp) link.
- [ ] One test booking completed on `/book/<slug>` from a real phone and confirmed in `/dashboard`.

## Day 1–3 — Accurate Reminder Disclosure
- [ ] Staff knows how to check daily bookings and pause AI (`STOP` / takeover phrase).
- [ ] Clinic briefed on exact automated reminder behavior (`api/cron/reminders/route.ts`, **Growth / Concierge plans**, skips opted-out patients, runs automatically **once daily at 07:30 IST**):
  - **Sent to patients** (not the clinic):
    - **Next-day confirmed appointments:** WhatsApp + email (`REMINDER_24HR`).
    - **Same-day 07:15–10:00 IST appointments:** morning WhatsApp (`REMINDER_2HR`). *(Later same-day appointments receive only the 24h reminder sent the morning before.)*
- [ ] Bill of Supply (Non-GST) receipt confirmed in email (verify `RESEND_FROM_EMAIL` & SPF/DMARC once DNS is added).

## Day 12–14 — Trial Conversion Check
- [ ] Check whether the trial received at least 1 real booking and review usage (`up to 50 bookings`).
- [ ] Ask whether Docodo solved their booking/no-show problem before pitching Starter (`₹1,499/mo`) or Growth (`₹3,499/mo`).
