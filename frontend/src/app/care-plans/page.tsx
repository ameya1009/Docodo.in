import React from "react";
import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/metadata";
import { Nav } from "@/components/sections/01-Nav";
import { CarePlans as CarePlansSection } from "@/components/sections/07-CarePlans";
import { Footer } from "@/components/sections/13-Footer";

export const metadata: Metadata = buildPageMetadata(
  "Clinic Care Plans & AI Practice Growth",
  "Predictable monthly Care Plans for clinics and doctors: AI WhatsApp bots, automated reminders, review collection, and DPDP Act 2023 aligned cloud hosting.",
  "/care-plans"
);

export default function CarePlansPage() {
  return (
    <main className="relative bg-[var(--bg-void)] min-h-screen pt-20">
      <Nav />
      <CarePlansSection />
      
      {/* FAQ Section (Optional but recommended for pricing page) */}
      <section className="py-24 bg-[var(--bg-deep)]">
        <div className="container max-w-3xl">
          <h3 className="text-3xl font-black mb-12 text-center">Frequently Asked Questions</h3>
          <div className="space-y-8">
            {[
              { q: "Is Docodo free?", a: "Yes — you can start with a 14-day free trial, up to 50 bookings, no credit card required." },
              { q: "Can I switch plans later?", a: "Yes. You can switch between Starter (₹1,499/mo), Growth (₹3,499/mo), and Concierge one-time setup (₹7,999), or cancel before your next billing cycle." },
              { q: "How long does onboarding take?", a: "Self-serve booking pages go live in minutes. Done-for-you Concierge setup is completed after your onboarding details and payment are confirmed, with timing dependent on Meta/WhatsApp approval and clinic inputs." },
              { q: "Is my data secure?", a: "We use encrypted cloud infrastructure with tenant-isolated access controls designed to align with the DPDP Act 2023. Data processing and sub-processors are detailed in our Privacy Policy." },
            ].map((item, i) => (
              <div key={i} className="space-y-3">
                <h4 className="text-lg font-bold text-[var(--lime)]">Q: {item.q}</h4>
                <p className="text-[var(--text-secondary)]">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
