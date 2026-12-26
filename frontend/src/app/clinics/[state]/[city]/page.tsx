import React from "react";
import Link from "next/link";
import { safeJsonLdStringify } from "@/lib/json-ld";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { ArrowRight, MapPin, ShieldCheck, CheckCircle2, Calendar } from "lucide-react";

export const revalidate = 300;

interface Props {
  params: Promise<{ state: string; city: string }>;
}

function formatLocationName(slug: string): string {
  return decodeURIComponent(slug)
    .split("-")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { state, city } = await params;
  const stateName = formatLocationName(state);
  const cityName = formatLocationName(city);

  return {
    title: `Clinics & Doctors in ${cityName}, ${stateName} | 0% Commission Online Booking — Docodo`,
    description: `Book appointments directly with independent clinics, dentists, dermatologists, and specialists in ${cityName}, ${stateName}. Instant WhatsApp confirmations & 0% commission.`,
  };
}

export default async function CityClinicsLandingPage({ params }: Props) {
  const { state, city } = await params;
  const stateName = formatLocationName(state);
  const cityName = formatLocationName(city);

  let clinics: Array<{
    id: string;
    slug: string;
    name: string;
    industry: string;
    city: string | null;
    state: string | null;
    address: string | null;
    phone: string | null;
  }> = [];

  try {
    clinics = await prisma.business.findMany({
      where: {
        isPublished: true,
        city: { contains: cityName, mode: "insensitive" },
      },
      select: {
        id: true,
        slug: true,
        name: true,
        industry: true,
        city: true,
        state: true,
        address: true,
        phone: true,
      },
      take: 30,
      orderBy: { createdAt: "desc" },
    });
  } catch {
    clinics = [];
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: `Docodo Healthcare Network — ${cityName}`,
    description: `Direct online appointment booking & WhatsApp clinic automation in ${cityName}, ${stateName}.`,
    url: `https://docodo.in/clinics/${state}/${city}`,
    address: {
      "@type": "PostalAddress",
      addressLocality: cityName,
      addressRegion: stateName,
      addressCountry: "IN",
    },
    areaServed: {
      "@type": "City",
      name: cityName,
    },
  };

  return (
    <main className="min-h-screen bg-[var(--bg-void)] text-white pt-28 pb-20 px-4">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(jsonLd) }}
      />
      <div className="max-w-5xl mx-auto space-y-12">
        {/* Hero Header */}
        <section className="text-center space-y-5">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
            <MapPin size={14} /> {cityName}, {stateName} • State-Wide Clinic Network
          </div>
          <h1 className="font-display font-black text-3xl sm:text-5xl tracking-tight leading-tight">
            Verified Clinics &amp; Direct OPD Booking in{" "}
            <span className="text-[var(--lime)]">{cityName}</span>
          </h1>
          <p className="text-[var(--text-secondary)] max-w-2xl mx-auto text-sm sm:text-base">
            Book appointments directly with independent doctors and clinics in {cityName}, {stateName} with
            instant WhatsApp confirmations, zero aggregator redirects, and 0% booking commission.
          </p>
          <div className="flex flex-wrap justify-center gap-4 pt-2">
            <Link
              href="/onboarding"
              className="px-6 py-3 rounded-xl bg-[var(--lime)] text-black font-bold text-sm flex items-center gap-2 hover:opacity-90 transition-opacity"
            >
              List Your {cityName} Clinic in 15 Mins <ArrowRight size={16} />
            </Link>
            <Link
              href="/demo"
              className="px-6 py-3 rounded-xl bg-white/5 border border-white/15 text-white font-semibold text-sm hover:bg-white/10 transition-colors"
            >
              Request Doctor Walkthrough
            </Link>
          </div>
        </section>

        {/* Published Clinics Grid */}
        <section className="space-y-6">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h2 className="text-xl font-bold">
              Active Clinics in {cityName} ({clinics.length})
            </h2>
            <span className="text-xs text-emerald-400 flex items-center gap-1.5">
              <ShieldCheck size={14} /> DPDP Act 2023 Compliant
            </span>
          </div>

          {clinics.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {clinics.map((clinic) => (
                <div
                  key={clinic.id}
                  className="p-5 rounded-2xl bg-[var(--bg-surface)] border border-white/10 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                      {clinic.industry}
                    </span>
                    <h3 className="text-lg font-bold text-white">{clinic.name}</h3>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {clinic.address || `${clinic.city || cityName}, ${clinic.state || stateName}`}
                    </p>
                  </div>
                  <Link
                    href={`/book/${clinic.slug}`}
                    className="w-full py-2.5 px-4 rounded-xl bg-white text-black font-bold text-xs flex items-center justify-center gap-2 hover:bg-zinc-200 transition-colors"
                  >
                    <Calendar size={14} /> Book Appointment
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 rounded-2xl bg-[var(--bg-surface)] border border-white/10 text-center space-y-3">
              <p className="text-sm text-[var(--text-secondary)]">
                Are you a doctor or clinic owner in {cityName}, {stateName}? Be the first featured practice in your locality.
              </p>
              <div className="flex flex-wrap justify-center gap-4 text-xs text-emerald-400">
                <span className="flex items-center gap-1">
                  <CheckCircle2 size={14} /> 0% Commission
                </span>
                <span className="flex items-center gap-1">
                  <CheckCircle2 size={14} /> Automated WhatsApp Reminders
                </span>
                <span className="flex items-center gap-1">
                  <CheckCircle2 size={14} /> Direct Patient UPI Settlement
                </span>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
