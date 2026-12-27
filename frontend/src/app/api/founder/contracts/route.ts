import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { z } from "zod";
import { isFounderAuthenticated } from "@/lib/founder-auth";
import { prisma } from "@/lib/prisma";
import {
  DEFAULT_CLINIC_PROVIDES,
  DEFAULT_DOCODO_PROVIDES,
  generateContractHtml,
  resolveMonthlyFee,
  resolvePublicBaseUrl,
} from "@/lib/contracts/contract-generator";

export const dynamic = "force-dynamic";

const CreateContractSchema = z.object({
  leadEntityId: z.string().optional(),
  businessId: z.string().optional(),
  clinicName: z.string().min(1),
  doctorName: z.string().min(1),
  doctorEmail: z.string().email(),
  doctorPhone: z.string().min(6),
  clinicAddress: z.string().optional(),
  city: z.string().optional().default("Pune"),
  detectedProblems: z.string().optional(),
  setupFeeInr: z.number().int().min(0).optional().default(7999),
  monthlyPlanId: z.enum(["starter", "growth"]).optional().default("starter"),
  clinicProvides: z.array(z.string()).optional(),
  docodoProvides: z.array(z.string()).optional(),
  sendEmail: z.boolean().optional().default(true),
});

export async function GET() {
  const isAuth = await isFounderAuthenticated();
  if (!isAuth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const contracts = await prisma.clinicContract.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return NextResponse.json({ contracts });
}

export async function POST(req: NextRequest) {
  const isAuth = await isFounderAuthenticated();
  if (!isAuth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = CreateContractSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid contract payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const resolvedPlan = resolveMonthlyFee(data.monthlyPlanId);
    const acceptanceToken = crypto.randomBytes(24).toString("hex");
    const clinicProvides = data.clinicProvides?.length ? data.clinicProvides : DEFAULT_CLINIC_PROVIDES;
    const docodoProvides = data.docodoProvides?.length ? data.docodoProvides : DEFAULT_DOCODO_PROVIDES;

    const baseUrl = resolvePublicBaseUrl();
    const acceptanceUrl = `${baseUrl}/contracts/accept/${acceptanceToken}`;

    const contractHtml = generateContractHtml({
      clinicName: data.clinicName,
      doctorName: data.doctorName,
      doctorEmail: data.doctorEmail,
      doctorPhone: data.doctorPhone,
      clinicAddress: data.clinicAddress,
      city: data.city,
      detectedProblems: data.detectedProblems,
      setupFeeInr: data.setupFeeInr,
      monthlyPlanId: resolvedPlan.planId,
      monthlyFeeInr: resolvedPlan.monthlyFeeInr,
      acceptanceToken,
      clinicProvides,
      docodoProvides,
    });

    let emailSent = false;
    let emailNotice: string | null = null;

    if (data.sendEmail) {
      const resendKey = process.env.RESEND_API_KEY;
      if (resendKey) {
        try {
          const resend = new Resend(resendKey);
          const { error } = await resend.emails.send({
            from: process.env.OUTREACH_FROM_EMAIL || "Ameya at Docodo <founder@docodo.in>",
            to: [data.doctorEmail],
            subject: `Service Agreement & Setup Link for ${data.clinicName} — Docodo.in`,
            html: contractHtml,
          });
          if (error) {
            console.error("[Founder Contracts] Resend email error:", error);
            emailNotice = "Failed to email contract — share the acceptanceUrl directly.";
          } else {
            emailSent = true;
          }
        } catch (err: unknown) {
          console.error("[Founder Contracts] Email dispatch exception:", err);
          emailNotice = "Failed to email contract — share the acceptanceUrl directly.";
        }
      } else {
        emailNotice = "RESEND_API_KEY not configured — share the acceptanceUrl directly.";
      }
    }

    const contract = await prisma.clinicContract.create({
      data: {
        leadEntityId: data.leadEntityId || null,
        businessId: data.businessId || null,
        clinicName: data.clinicName,
        doctorName: data.doctorName,
        doctorEmail: data.doctorEmail,
        doctorPhone: data.doctorPhone,
        clinicAddress: data.clinicAddress || null,
        city: data.city,
        detectedProblems: data.detectedProblems || null,
        clinicProvides,
        docodoProvides,
        setupFeeInr: data.setupFeeInr,
        monthlyPlanId: resolvedPlan.planId,
        monthlyFeeInr: resolvedPlan.monthlyFeeInr,
        acceptanceToken,
        status: emailSent ? "SENT" : "DRAFT",
        pdfUrl: acceptanceUrl,
      },
    });

    return NextResponse.json({
      success: true,
      contract,
      acceptanceUrl,
      emailSent,
      emailNotice,
      contractHtml,
    });
  } catch (error: unknown) {
    console.error("[Founder Contracts POST]", error);
    return NextResponse.json({ error: "Failed to create contract" }, { status: 500 });
  }
}
