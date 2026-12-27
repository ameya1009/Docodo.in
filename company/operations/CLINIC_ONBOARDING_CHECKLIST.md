# 1-Page Clinic Onboarding & Go-Live Checklist

**Owner:** Customer Success Lead (`DOC-EMP-025`) → **Reviewed by:** COO (`DOC-EMP-005`)  
**Status:** `READY FOR USE` *(Aligned strictly with what `main` delivers today.)*

## Day 0 — Setup (15 Minutes)
- [ ] Clinic account created & email verified (`/auth/signup`).
- [ ] Plan activated (14-day Pilot `₹0`, Starter `₹1,499/mo`, Growth `₹3,499/mo`, or Concierge `₹7,999` one-time).
- [ ] Services, fees, slot durations, and canonical `MON–SUN` working hours entered.
- [ ] Direct Clinic UPI ID / Pay-at-Venue confirmed (no Razorpay appointment collection).
- [ ] Printable desk QR standee generated at `/tools/qr-standee` linking to `/book/<slug>`.
- [ ] One test booking completed on `/book/<slug>` from a real phone and confirmed in `/dashboard`.

## Day 1–3 — Staff Adoption
- [ ] Receptionist knows how to check daily bookings and pause AI (`STOP` / takeover phrase).
- [ ] Clinic informed that automated reminders run as a **daily morning digest** (07:30 IST on current Hobby cron).
- [ ] Bill of Supply (Non-GST) receipt confirmed in email (verify `RESEND_FROM_EMAIL` & SPF/DMARC once DNS is added).

## Day 12–14 — Pilot Conversion Check
- [ ] Review booking count during 14-day Pilot trial (`50` max).
- [ ] Offer clean upgrade to Starter (`₹1,499/mo`) or Growth (`₹3,499/mo`) before trial expiry.
