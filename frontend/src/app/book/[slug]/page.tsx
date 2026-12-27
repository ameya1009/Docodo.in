import React, { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { DEMO_CLINIC_BUSINESS, DEMO_CLINIC_SLUG } from "@/lib/demo-clinic";
import BookingPageClient from "./BookingPageClient";
import { safeJsonLdStringify } from "@/lib/json-ld";
import type { Metadata } from "next";

export const revalidate = 30; // Storefront ISR: 30s cache protects DB from read bursts

interface Props {
  params: Promise<{ slug: string }>;
}

// React cache() deduplicates business fetching between generateMetadata and BookingPage within a single request
const getCachedBusiness = cache(async (slug: string) => {
  let business: any = null;
  try {
    business = await prisma.business.findUnique({
      where: { slug },
      include: {
        services: { where: { isActive: true }, orderBy: { order: "asc" } },
        staff: { where: { isActive: true } },
        workingHours: true,
      },
    });
  } catch (err) {
    console.warn("[BookingPage Prisma Fallback]:", err);
  }

  // Supabase DB Fallback if Prisma connection failed or returned null
  if (!business) {
    try {
      const { db } = await import("@/lib/supabase-db");
      business = await db.business.findUnique({
        where: { slug },
        include: {
          services: true,
          staff: true,
          workingHours: true,
        },
      });
      if (business && Array.isArray(business.services)) {
        business.services = business.services.filter((s: any) => s.isActive !== false);
      }
    } catch (sbErr) {
      console.warn("[BookingPage Supabase Fallback Error]:", sbErr);
    }
  }

  if (!business && slug === DEMO_CLINIC_SLUG) {
    return DEMO_CLINIC_BUSINESS;
  }

  return business;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  try {
    const { slug } = await params;
    const business = await getCachedBusiness(slug);

    if (!business) {
      return {
        title: `Book Online | Docodo Instant Appointments`,
        description: `Book appointments online 24/7 with instant WhatsApp reminders on Docodo.in`,
      };
    }

    return {
      title: `Book ${business.name} | ${business.industry} in ${business.city ?? "India"}`,
      description: business.seoDesc ?? business.description ?? `Book an appointment at ${business.name}`,
      openGraph: {
        title: `Book ${business.name}`,
        description: business.seoDesc ?? business.description ?? `Online booking for ${business.name}`,
      },
    };
  } catch {
    return {
      title: `Book Online | Docodo`,
      description: `Instant online booking & automated WhatsApp reminders`,
    };
  }
}

export default async function BookingPage({ params }: Props) {
  const { slug } = await params;
  const business = await getCachedBusiness(slug);
  let bookedSlots: any[] = [];

  if (business && !business.isDemo) {
    try {
      const today = new Date().toISOString().split("T")[0];
      const in30 = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
      bookedSlots = await prisma.booking.findMany({
        where: {
          businessId: business.id,
          date: { gte: today, lte: in30 },
          status: { in: ["CONFIRMED", "PENDING"] },
        },
        select: { date: true, startTime: true, endTime: true, staffId: true },
      });
    } catch (err) {
      console.warn("[BookingPage bookedSlots query error]:", err);
    }
  }

  // If business does not exist or is unpublished, return HTTP 404
  if (!business || business.isPublished === false) {
    notFound();
  }

  const isDental =
    business.industry?.toLowerCase().includes("dent") ||
    business.name?.toLowerCase().includes("dental") ||
    business.name?.toLowerCase().includes("dentist");

  const schemaType = isDental ? "Dentist" : "MedicalBusiness";

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": schemaType,
    name: business.name,
    description: business.seoDesc || business.description || `Book an appointment at ${business.name}`,
    url: `https://docodo.in/book/${slug}`,
    telephone: business.phone || undefined,
    email: business.email || undefined,
    address: {
      "@type": "PostalAddress",
      streetAddress: business.address || undefined,
      addressLocality: business.city || "Pune",
      addressRegion: business.state || "Maharashtra",
      addressCountry: "IN",
    },
    priceRange: "₹₹",
    openingHoursSpecification: Array.isArray(business.workingHours)
      ? business.workingHours
          .filter((wh: any) => wh.isOpen !== false)
          .map((wh: any) => {
            const dayMap: Record<string, string> = {
              MON: "https://schema.org/Monday",
              TUE: "https://schema.org/Tuesday",
              WED: "https://schema.org/Wednesday",
              THU: "https://schema.org/Thursday",
              FRI: "https://schema.org/Friday",
              SAT: "https://schema.org/Saturday",
              SUN: "https://schema.org/Sunday",
            };
            return {
              "@type": "OpeningHoursSpecification",
              dayOfWeek: dayMap[wh.day?.toUpperCase()] || wh.day,
              opens: wh.openTime || "09:00",
              closes: wh.closeTime || "18:00",
            };
          })
      : undefined,
    makesOffer: Array.isArray(business.services)
      ? business.services.map((svc: any) => ({
          "@type": "Offer",
          itemOffered: {
            "@type": "MedicalProcedure",
            name: svc.name,
            description: svc.description || undefined,
          },
          price: svc.price,
          priceCurrency: "INR",
        }))
      : undefined,
    potentialAction: {
      "@type": "ReserveAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `https://docodo.in/book/${slug}`,
        inLanguage: "en-IN",
        actionPlatform: [
          "http://schema.org/DesktopWebPlatform",
          "http://schema.org/MobileWebPlatform",
          "http://schema.org/IOSPlatform",
          "http://schema.org/AndroidPlatform",
        ],
      },
      result: {
        "@type": "Reservation",
        name: `Appointment at ${business.name}`,
      },
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(jsonLd) }}
      />
      <BookingPageClient
        business={business}
        bookedSlots={bookedSlots}
      />
    </>
  );
}
