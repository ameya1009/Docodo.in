import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Nav } from "@/components/sections/01-Nav";
import { Footer } from "@/components/sections/13-Footer";
import { buildPageMetadata } from "@/lib/metadata";
import { MapPin, ArrowRight, ShieldCheck, Building2, Calculator } from "lucide-react";

export const metadata: Metadata = buildPageMetadata(
  "Indian Clinic & Doctor Booking Directory by State & City",
  "Browse independent clinics, dentists, dermatologists, and OPD practices across Maharashtra, Karnataka, Delhi, Tamil Nadu, Telangana, and Gujarat on Docodo.",
  "/clinics"
);

const DIRECTORY_STATES = [
  {
    state: "Maharashtra",
    stateSlug: "maharashtra",
    cities: [
      { name: "Pune", slug: "pune" },
      { name: "Mumbai", slug: "mumbai" },
      { name: "Nagpur", slug: "nagpur" },
      { name: "Nashik", slug: "nashik" },
      { name: "Thane", slug: "thane" },
    ],
  },
  {
    state: "Karnataka",
    stateSlug: "karnataka",
    cities: [
      { name: "Bengaluru", slug: "bengaluru" },
      { name: "Mysuru", slug: "mysuru" },
    ],
  },
  {
    state: "Delhi",
    stateSlug: "delhi",
    cities: [
      { name: "New Delhi", slug: "new-delhi" },
      { name: "Dwarka", slug: "dwarka" },
    ],
  },
  {
    state: "Tamil Nadu",
    stateSlug: "tamil-nadu",
    cities: [
      { name: "Chennai", slug: "chennai" },
      { name: "Coimbatore", slug: "coimbatore" },
    ],
  },
  {
    state: "Telangana",
    stateSlug: "telangana",
    cities: [{ name: "Hyderabad", slug: "hyderabad" }],
  },
  {
    state: "Gujarat",
    stateSlug: "gujarat",
    cities: [
      { name: "Ahmedabad", slug: "ahmedabad" },
      { name: "Surat", slug: "surat" },
    ],
  },
];

export default function ClinicsDirectoryPage() {
  return (
    <main className="min-h-screen bg-[var(--bg-void)] text-white pt-24">
      <Nav />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16 space-y-12">
        <section className="text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[var(--lime-ghost)] border border-[var(--lime)]/30 text-[var(--lime)] text-xs font-mono font-bold">
            <Building2 size={14} /> Pan-India Clinic Software &amp; OPD Directory
          </div>
          <h1 className="text-3xl sm:text-5xl font-display font-black tracking-tight">
            Independent Clinics &amp; Doctors Across India
          </h1>
          <p className="text-sm sm:text-base text-[var(--text-secondary)] max-w-2xl mx-auto">
            Find verified clinics offering 0% commission direct OPD booking, instant WhatsApp confirmations, and direct UPI settlement across major Indian cities.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href="/onboarding"
              className="px-6 py-3 rounded-xl bg-[var(--lime)] text-black font-bold text-sm inline-flex items-center gap-2 hover:brightness-110 transition-all"
            >
              List Your Clinic in 15 Mins <ArrowRight size={16} />
            </Link>
            <Link
              href="/tools/roi-calculator"
              className="px-6 py-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-default)] text-white font-semibold text-sm inline-flex items-center gap-2 hover:border-[var(--lime)]/50 transition-all"
            >
              <Calculator size={16} className="text-[var(--lime)]" /> Calculate Clinic ROI
            </Link>
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {DIRECTORY_STATES.map((group) => (
            <div
              key={group.stateSlug}
              className="p-6 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-default)] space-y-4"
            >
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
                <h2 className="text-xl font-bold font-display flex items-center gap-2">
                  <MapPin size={18} className="text-[var(--lime)]" />
                  {group.state}
                </h2>
                <span className="text-[11px] font-mono text-emerald-400 flex items-center gap-1">
                  <ShieldCheck size={13} /> DPDP Ready
                </span>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {group.cities.map((city) => (
                  <Link
                    key={city.slug}
                    href={`/clinics/${group.stateSlug}/${city.slug}`}
                    className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--lime)] text-xs font-semibold text-white hover:text-[var(--lime)] transition-all inline-flex items-center gap-1.5"
                  >
                    <span>Clinics in {city.name}</span>
                    <ArrowRight size={12} />
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </section>
      </div>

      <Footer />
    </main>
  );
}
