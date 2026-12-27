import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireFeature } from "@/lib/services/entitlement-service";
import { FEATURE_KEYS } from "@/lib/plans-config";
import { generateAIResponse, type BusinessContext } from "@/lib/engines/ai-engine";

function buildDeterministicMarketingPost(params: {
  clinicName: string;
  bookingSlug: string;
  platform: string;
  topic?: string;
  city?: string | null;
}): string {
  const bookingUrl = `https://www.docodo.in/book/${params.bookingSlug}`;
  const locationSuffix = params.city ? ` in ${params.city}` : "";
  const focus = params.topic?.trim() || "hassle-free OPD consultations";

  if (params.platform === "WHATSAPP") {
    return `Namaste from *${params.clinicName}*${locationSuffix}! Book your slot for *${focus}* in 30 seconds with zero waiting-room delays: ${bookingUrl}`;
  }
  if (params.platform === "LINKEDIN") {
    return `At ${params.clinicName}${locationSuffix}, patients can now schedule ${focus} online in under 30 seconds with instant WhatsApp confirmation.\n\nBook your visit: ${bookingUrl}`;
  }
  return `Skip the clinic queue at ${params.clinicName}${locationSuffix}! Book your appointment for ${focus} online in 30 seconds & get instant WhatsApp confirmation.\n\nBook now: ${bookingUrl} #HealthcareIndia #ClinicBooking`;
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const business = await prisma.business.findFirst({
      where: { ownerId: session.user.id },
      select: {
        id: true,
        name: true,
        slug: true,
        industry: true,
        city: true,
        address: true,
        services: {
          where: { isActive: true },
          select: { name: true, price: true, duration: true, description: true },
          take: 5,
        },
      },
    });

    if (!business) {
      return NextResponse.json({ error: "Business not found" }, { status: 404 });
    }

    // Require Growth AI_MARKETING feature
    await requireFeature(business.id, FEATURE_KEYS.AI_MARKETING);

    const body = await req.json().catch(() => ({}));
    const platform = String(body.platform || "INSTAGRAM").toUpperCase();
    const topic = typeof body.topic === "string" ? body.topic.trim() : "";
    const bookingSlug = business.slug || "demo-clinic";

    const context: BusinessContext = {
      businessName: business.name,
      industry: business.industry || "Clinic",
      city: business.city,
      address: business.address,
      services: business.services || [],
      workingHours: [],
      bookingSlug,
    };

    const prompt = `Write a concise, ethical, high-converting ${platform} post for ${business.name}${topic ? ` focused on "${topic}"` : ""}. Include the booking link https://www.docodo.in/book/${bookingSlug}. Do not make unverified medical cure claims.`;
    const aiResult = await generateAIResponse(prompt, context);

    const content =
      aiResult.providerUsed === "HEURISTIC_FALLBACK" || !aiResult.text?.trim()
        ? buildDeterministicMarketingPost({
            clinicName: business.name,
            bookingSlug,
            platform,
            topic,
            city: business.city,
          })
        : aiResult.text.trim();

    return NextResponse.json({
      success: true,
      content,
      platform,
      provider: aiResult.providerUsed,
    });
  } catch (error: any) {
    if (error.name === "EntitlementError") {
      return NextResponse.json(
        { error: error.message, featureKey: error.featureKey, planId: error.planId },
        { status: error.statusCode || 403 }
      );
    }
    console.error("[Marketing Generate Error]", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
