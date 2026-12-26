import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isFounderAuthenticated } from "@/lib/founder-auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const ImportedLeadSchema = z.object({
  clinic_name: z.string().min(1),
  doctor_name: z.string().optional().default(""),
  phone: z.string().optional().default(""),
  email: z.string().optional().default(""),
  address: z.string().optional().default(""),
  city: z.string().optional().default("Pune"),
  website: z.string().optional().default(""),
  social_links: z.record(z.string(), z.string()).optional().default({}),
  rating: z.number().optional().default(0),
  review_evidence: z.string().optional().default(""),
  detected_problem: z.string().optional().default(""),
  is_docodo_solvable: z.boolean().optional().default(true),
  matched_docodo_features: z.array(z.string()).optional().default([]),
  recommended_plan: z.string().optional().default("Starter ₹999/mo"),
  email_subject: z.string().optional().default(""),
  personalized_email: z.string().optional().default(""),
  personalized_whatsapp_draft: z.string().optional().default(""),
  personalized_social_draft: z.string().optional().default(""),
  source: z.string().optional().default("google_places"),
});

const ImportBatchSchema = z.object({
  leads: z.array(ImportedLeadSchema).min(1),
});

function normalizePhone(phone: string): string | null {
  const digits = phone.replace(/\D/g, "");
  if (!digits) return null;
  return digits.slice(-10);
}

function normalizeDomain(website: string): string | null {
  if (!website) return null;
  try {
    const url = new URL(website.startsWith("http") ? website : `https://${website}`);
    return url.hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  const isAuth = await isFounderAuthenticated();
  if (!isAuth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = ImportBatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid lead batch payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    let importedCount = 0;
    let updatedCount = 0;
    const entityIds: string[] = [];

    for (const lead of parsed.data.leads) {
      const normalizedPhone = normalizePhone(lead.phone);
      const normalizedDomain = normalizeDomain(lead.website);

      const existing = await prisma.leadEntity.findFirst({
        where: {
          OR: [
            ...(normalizedPhone ? [{ normalizedPhone }] : []),
            { canonicalName: lead.clinic_name, city: lead.city },
          ],
        },
      });

      const metadata = {
        doctorName: lead.doctor_name,
        email: lead.email,
        recommendedPlan: lead.recommended_plan,
        matchedFeatures: lead.matched_docodo_features,
        whatsappDraft: lead.personalized_whatsapp_draft,
        socialDraft: lead.personalized_social_draft,
      };

      let entityId: string;

      if (existing) {
        const updated = await prisma.leadEntity.update({
          where: { id: existing.id },
          data: {
            normalizedDomain: normalizedDomain || existing.normalizedDomain,
            normalizedPhone: normalizedPhone || existing.normalizedPhone,
            address: lead.address || existing.address,
            crmStage: lead.is_docodo_solvable ? "outreach_ready" : "suppressed",
            icpScore: lead.is_docodo_solvable ? 85 : 20,
            metadata,
          },
        });
        entityId = updated.id;
        updatedCount += 1;
      } else {
        const created = await prisma.leadEntity.create({
          data: {
            canonicalName: lead.clinic_name,
            normalizedDomain,
            normalizedPhone,
            city: lead.city,
            address: lead.address || null,
            industry: "Healthcare & Clinics",
            category: "Clinic",
            icpScore: lead.is_docodo_solvable ? 85 : 20,
            crmStage: lead.is_docodo_solvable ? "outreach_ready" : "suppressed",
            primarySource: lead.source || "google_places",
            notes: lead.detected_problem || null,
            metadata,
          },
        });
        entityId = created.id;
        importedCount += 1;
      }

      entityIds.push(entityId);

      // Upsert primary Google Places / Website identity
      const existingPrimaryIdentity = await prisma.socialIdentity.findFirst({
        where: { leadEntityId: entityId, platform: "google_places" },
      });
      if (existingPrimaryIdentity) {
        await prisma.socialIdentity.update({
          where: { id: existingPrimaryIdentity.id },
          data: {
            displayName: lead.clinic_name,
            profileUrl: lead.website || existingPrimaryIdentity.profileUrl,
            rating: lead.rating || existingPrimaryIdentity.rating,
          },
        });
      } else {
        await prisma.socialIdentity.create({
          data: {
            leadEntityId: entityId,
            platform: "google_places",
            displayName: lead.clinic_name,
            profileUrl: lead.website || null,
            rating: lead.rating || 0,
          },
        });
      }

      // Record self-published social identities without duplicating
      for (const [platform, url] of Object.entries(lead.social_links || {})) {
        if (!url) continue;
        const normalizedPlatform = platform.toLowerCase();
        const existingSocial = await prisma.socialIdentity.findFirst({
          where: { leadEntityId: entityId, platform: normalizedPlatform },
        });
        if (existingSocial) {
          await prisma.socialIdentity.update({
            where: { id: existingSocial.id },
            data: {
              profileUrl: url,
              displayName: lead.doctor_name || lead.clinic_name,
            },
          });
        } else {
          await prisma.socialIdentity.create({
            data: {
              leadEntityId: entityId,
              platform: normalizedPlatform,
              profileUrl: url,
              displayName: lead.doctor_name || lead.clinic_name,
            },
          });
        }
      }

      // Record OpportunityRecord for Docodo-solvable problems without duplicating
      if (lead.is_docodo_solvable && lead.detected_problem) {
        const existingOpp = await prisma.opportunityRecord.findFirst({
          where: { leadEntityId: entityId, problem: lead.detected_problem },
        });
        if (!existingOpp) {
          await prisma.opportunityRecord.create({
            data: {
              leadEntityId: entityId,
              problem: lead.detected_problem,
              evidence: lead.review_evidence || lead.detected_problem,
              source: lead.source || "google_places",
              recommendedSolution: lead.matched_docodo_features.join(", ") || "Docodo Booking & WhatsApp AI",
              recommendedProduct: lead.recommended_plan || "Starter ₹999/mo",
              status: "OPEN",
            },
          });
        }
      }
    }

    return NextResponse.json({
      success: true,
      imported: importedCount,
      updated: updatedCount,
      totalProcessed: parsed.data.leads.length,
      entityIds,
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Failed to import leads";
    console.error("[Founder Leads Import]", error);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
