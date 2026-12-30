import { NextRequest, NextResponse } from "next/server";
import { isFounderAuthenticated } from "@/lib/founder-auth";
import { DocodoBackendAPI } from "@/lib/api-client";

export const dynamic = "force-dynamic";

const CAMPAIGN_PROMPTS: Record<string, string> = {
  INSTA_REEL_FOUNDER: `You are the lead healthcare marketing strategist for Docodo.in (an AI appointment booking & WhatsApp CRM operating system for Indian doctors, dental clinics, dermatologists, and specialty OPD practices).
Task: Write a high-converting 30-45s Instagram Reel Script to get clinic owners and doctors to sign up on docodo.in.
Format:
1. ⚡ 3s Scroll-Stopping Hook (Visual + Audio) e.g., "If you run a clinic in India and still manage OPD bookings manually on WhatsApp, missed calls and double-bookings add up fast..."
2. 💡 Problem Agitation: Double-bookings, missed patient calls during consultations, and manual follow-ups that lead to avoidable no-shows.
3. 🚀 The Docodo Solution: 24/7 AI WhatsApp Booking, direct clinic UPI / Pay-at-Clinic settlement with 0% commission, and automated reminder alerts.
4. 🎯 Clear CTA: "Link in bio to launch your clinic booking page in 15 minutes or DM 'CLINIC' for a free live walkthrough."
5. 🎵 Trending Audio & Visual B-Roll recommendations.`,

  INSTA_CAROUSEL_FOUNDER: `You are the chief content creator for Docodo.in's official Instagram.
Task: Create a 5-Slide educational carousel blueprint designed to attract Indian doctors and clinic owners.
Format:
- Slide 1: High curiosity title (e.g. "5 Ways Manual Scheduling Costs Indian Clinics Bookings (And The 1-Click Fix)")
- Slide 2: The "Manual WhatsApp" Trap (Why front-desk manual replies lose evening & weekend patients)
- Slide 3: The "No-Show" Problem (Why automated WhatsApp reminders help reduce missed OPD slots)
- Slide 4: Direct Clinic UPI & 0% Commission (Keep 100% of your consultation fees with zero middleman deductions)
- Slide 5: The Fix: Launch your automated clinic booking page on Docodo.in in under 15 mins (Link in bio)
Include caption with 10 viral Indian healthcare growth hashtags (#IndianDoctors #ClinicManagement #DentalClinicIndia #Docodo #HealthcareIndia).`,

  COLD_WHATSAPP_PITCH: `Write a high-converting, respectful, and personalized cold WhatsApp outreach message from Ameya (Founder of Docodo.in) to a doctor or clinic owner in India.
Key Points:
- Warm greeting addressing the doctor/clinic
- Mention we noticed their great patient reviews and want to help them automate OPD appointments & cut no-shows
- 14-day free trial with 0% commission on consultation fees
- Direct link to test a live clinic demo: docodo.in/demo
- Keep it under 120 words with clean formatting and emojis.`,

  INSTA_COLD_DM: `Write a 3-step high-converting Instagram DM outreach script for Docodo.in sales team messaging dental clinics, dermatologists, physiotherapists, and specialty OPD doctors.
Step 1: Casual, value-first opener complimenting their patient care.
Step 2: Mentioning how similar clinics in Pune/Mumbai saved 10+ hours/week and stopped no-shows using 24/7 WhatsApp AI booking.
Step 3: Low-friction CTA (e.g., "Would it be okay if I share a 60-second video of how it works for your clinic?").`,

  GOOGLE_MAPS_OUTREACH: `Write a step-by-step cold outreach script for calling or messaging 4.5+ star rated businesses found on Google Maps that lack a direct booking website.
Format:
1. Identifying the gap (They get Google traffic, but customers leave because there is no 1-click booking link).
2. The Proposition: Adding docodo.in/book/[name] to their Google Business profile to turn map visitors into paying appointments 24/7.
3. Pricing pitch: Flat ₹1,499/month, zero commission per booking.`,

  OBJECTION_BUSTER: `You are the lead sales closer for Docodo.in.
Task: Provide high-converting, empathetic, and persuasive scripts to crush the 4 most common merchant objections in India:
1. "We already manage everything fine on paper / WhatsApp": (Show how manual replies lose after-hours night bookings).
2. "We are not tech-savvy / Staff can't use computers": (Explain it's 100% automated on their existing WhatsApp number with zero tech skills needed).
3. "₹1,499/₹3,499 per month is too expensive": (Show ROI: saving just ONE missed consultation or dental appointment pays for the entire monthly subscription).
4. "We already get enough clients through word-of-mouth": (Explain how automated reminder alerts help reduce no-shows and encourage repeat visits).`,

  FOLLOWUP_SEQUENCE: `Write a 3-part WhatsApp automated follow-up sequence for Docodo.in leads who asked for info or received a demo link but haven't activated their account yet:
- Day 1 (24 Hours Later): Quick value check + offering a 5-minute setup call over Google Meet/WhatsApp.
- Day 3 (72 Hours Later): Workflow walkthrough ("How automated WhatsApp reminders and a direct booking link save front-desk follow-up time").
- Day 7 (Final Call): Clear next-step offer (14-day free trial up to 50 bookings, or done-for-you Concierge setup at ₹7,999 one-time).`,

  CONTENT_CALENDAR_7DAY: `Create a comprehensive 7-Day High-Engagement Social Media Content Calendar for Docodo.in's official Instagram and LinkedIn pages.
For each day (Monday to Sunday):
- Day & Topic Theme (e.g., Myth Busting, Case Study, Reel Hook, Behind the Scenes, Weekend Promo).
- Suggested Visual Format (Reel / 5-Slide Carousel / Single Graphic).
- Exact 2-sentence Scroll Stopping Hook.
- Key Value Point.
- Call to Action.`,

  GMT_PROSPECT_LEADS: `You are the Lead Intelligence Analyst for Docodo.in.
Task: Generate a targeted list of 5 high-potential local business archetypes/prospects for the selected category in Indian tier 1/2 cities.
For each prospect:
1. Realistic Business Name & Neighborhood/City.
2. Estimated Google Rating (e.g. 4.7★ with 150+ reviews).
3. The Exact Operational Gap (e.g., Has Instagram/Google profile but no instant booking link, manual WhatsApp only).
4. Personalized 1-Sentence Pitch Ameya can send directly on WhatsApp.
5. Estimated Monthly Revenue Increase if they switch to Docodo (₹30,000 - ₹60,000/mo).`,
};

export async function POST(request: NextRequest) {
  try {
    const isAuth = await isFounderAuthenticated();
    if (!isAuth) {
      return NextResponse.json({ error: "Unauthorized access to Founder Suite" }, { status: 401 });
    }

    const body = await request.json();
    const { campaignType = "INSTA_REEL_FOUNDER", targetIndustry = "Medical & Dental Clinics" } = body;

    const basePrompt = CAMPAIGN_PROMPTS[campaignType] || CAMPAIGN_PROMPTS.INSTA_REEL_FOUNDER;
    const prompt = `${basePrompt}\n\nTailor this specifically for target industry: ${targetIndustry}.`;

    const res = await DocodoBackendAPI.generateContent({
      type: "INSTAGRAM",
      prompt,
      industry: targetIndustry,
      name: "Docodo.in",
    });

    return NextResponse.json({
      success: true,
      campaignType,
      targetIndustry,
      content: res.content,
      engine: res.engine,
    });
  } catch (err: any) {
    console.error("[Founder Generate Campaign Error]", err);
    return NextResponse.json(
      { success: false, error: "Campaign generation failed" },
      { status: 500 }
    );
  }
}
