import { NextRequest, NextResponse } from "next/server";
import { isFounderAuthenticated } from "@/lib/founder-auth";
import { prisma } from "@/lib/prisma";
import { PLANS_CONFIG, PLAN_IDS } from "@/lib/plans-config";

export const dynamic = "force-dynamic";

function mapLeadStageToCrmStage(stage?: string): string {
  if (stage === "PAID_MERCHANT") return "won";
  if (stage === "CONTACTED") return "contacted";
  return "discovered";
}

function mapCrmStageToLeadStage(crmStage?: string | null): string {
  if (crmStage === "won") return "PAID_MERCHANT";
  if (crmStage === "contacted") return "CONTACTED";
  return "NEW_LEAD";
}

function normalizePhone(phone?: string): string | null {
  if (!phone) return null;
  const digits = String(phone).replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : null;
}

export async function GET() {
  const isAuth = await isFounderAuthenticated();
  if (!isAuth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const entities = await prisma.leadEntity.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    const leads = entities.map((e) => {
      const meta = (e.metadata && typeof e.metadata === "object" ? e.metadata : {}) as Record<string, unknown>;
      const rawExpected = Number(meta.expectedMonthly);
      return {
        id: e.id,
        businessName: e.canonicalName,
        ownerName: typeof meta.ownerName === "string" ? meta.ownerName : typeof meta.doctorName === "string" ? meta.doctorName : e.canonicalName,
        phone: e.normalizedPhone || "",
        city: e.city || "Pune",
        industry: e.industry || "Dental & Medical Clinics",
        stage: mapCrmStageToLeadStage(e.crmStage),
        expectedMonthly: Number.isFinite(rawExpected) && rawExpected > 0 ? rawExpected : 0,
        notes: e.notes || undefined,
        createdAt: e.createdAt.toISOString(),
      };
    });

    return NextResponse.json({ leads });
  } catch (error: unknown) {
    console.warn("[Founder Leads GET] Database query failed:", error);
    return NextResponse.json({ leads: [] });
  }
}

export async function POST(req: NextRequest) {
  const isAuth = await isFounderAuthenticated();
  if (!isAuth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const items = Array.isArray(body?.leads)
      ? body.leads
      : body?.lead
        ? [body.lead]
        : [];

    if (items.length === 0) {
      return NextResponse.json({ error: "No lead payload provided" }, { status: 400 });
    }

    let createdCount = 0;
    let updatedCount = 0;
    for (const lead of items) {
      if (!lead || typeof lead !== "object") continue;
      const canonicalName = String(lead.businessName || lead.ownerName || "New Lead").trim();
      if (!canonicalName) continue;

      const normalizedPhone = normalizePhone(lead.phone);
      const city = lead.city ? String(lead.city) : "Pune";
      const parsedExpected = Number(lead.expectedMonthly);
      const expectedMonthly =
        Number.isFinite(parsedExpected) && parsedExpected > 0
          ? parsedExpected
          : PLANS_CONFIG[PLAN_IDS.STARTER].price;

      const existing = await prisma.leadEntity.findFirst({
        where: {
          OR: [
            ...(normalizedPhone ? [{ normalizedPhone }] : []),
            { canonicalName, city },
          ],
        },
      });

      const incomingMeta = {
        ownerName: lead.ownerName ? String(lead.ownerName) : canonicalName,
        expectedMonthly,
      };

      if (existing) {
        const existingMeta =
          existing.metadata && typeof existing.metadata === "object"
            ? (existing.metadata as Record<string, unknown>)
            : {};
        await prisma.leadEntity.update({
          where: { id: existing.id },
          data: {
            canonicalName,
            normalizedPhone: normalizedPhone || existing.normalizedPhone,
            city,
            industry: lead.industry ? String(lead.industry) : existing.industry,
            crmStage: mapLeadStageToCrmStage(lead.stage),
            notes: lead.notes !== undefined ? (lead.notes ? String(lead.notes) : null) : existing.notes,
            metadata: { ...existingMeta, ...incomingMeta },
          },
        });
        updatedCount += 1;
      } else {
        await prisma.leadEntity.create({
          data: {
            canonicalName,
            normalizedPhone,
            city,
            industry: lead.industry ? String(lead.industry) : "Dental & Medical Clinics",
            crmStage: mapLeadStageToCrmStage(lead.stage),
            primarySource: "founder_crm",
            notes: lead.notes ? String(lead.notes) : null,
            metadata: incomingMeta,
          },
        });
        createdCount += 1;
      }
    }

    return NextResponse.json({ success: true, created: createdCount, updated: updatedCount });
  } catch (error: unknown) {
    console.error("[Founder Leads POST] Error persisting lead:", error);
    return NextResponse.json({ error: "Failed to save lead" }, { status: 500 });
  }
}
