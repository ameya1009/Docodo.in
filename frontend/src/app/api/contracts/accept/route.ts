import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { sendTelegramAlert } from "@/lib/telegram";
import { generateContractHtml } from "@/lib/contracts/contract-generator";
import { checkRateLimitAsync } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const TOKEN_REGEX = /^[a-zA-Z0-9_-]{8,128}$/;

const AcceptSchema = z.object({
  token: z.string().regex(TOKEN_REGEX, "Invalid acceptance token format"),
});

function getClientIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

export async function GET(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = await checkRateLimitAsync(`contracts_accept_get_${ip}`, {
    maxTokens: 20,
    intervalMs: 60_000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please try again shortly." },
      { status: 429, headers: { "Retry-After": String(Math.ceil(rl.resetInMs / 1000)) } }
    );
  }

  const token = new URL(req.url).searchParams.get("token")?.trim();
  if (!token || !TOKEN_REGEX.test(token)) {
    return NextResponse.json({ error: "Missing or invalid acceptance token" }, { status: 400 });
  }

  const contract = await prisma.clinicContract.findUnique({
    where: { acceptanceToken: token },
  });

  if (!contract) {
    return NextResponse.json({ error: "Contract not found" }, { status: 404 });
  }

  const contractHtml = generateContractHtml({
    clinicName: contract.clinicName,
    doctorName: contract.doctorName,
    doctorEmail: contract.doctorEmail,
    doctorPhone: contract.doctorPhone,
    clinicAddress: contract.clinicAddress,
    city: contract.city,
    detectedProblems: contract.detectedProblems,
    setupFeeInr: contract.setupFeeInr,
    monthlyPlanId: contract.monthlyPlanId,
    monthlyFeeInr: contract.monthlyFeeInr,
    acceptanceToken: contract.acceptanceToken,
    clinicProvides: Array.isArray(contract.clinicProvides) ? (contract.clinicProvides as string[]) : undefined,
    docodoProvides: Array.isArray(contract.docodoProvides) ? (contract.docodoProvides as string[]) : undefined,
  });

  // Redact internal/sensitive fields (acceptedByIp, leadEntityId) from unauthenticated token lookup
  const { acceptedByIp: _ip, leadEntityId: _leadId, ...safeContract } = contract;

  return NextResponse.json({ contract: safeContract, contractHtml });
}

export async function POST(req: NextRequest) {
  try {
    const clientIp = getClientIp(req);
    const rl = await checkRateLimitAsync(`contracts_accept_post_${clientIp}`, {
      maxTokens: 20,
      intervalMs: 60_000,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many acceptance attempts. Please try again shortly." },
        { status: 429, headers: { "Retry-After": String(Math.ceil(rl.resetInMs / 1000)) } }
      );
    }

    const body = await req.json();
    const parsed = AcceptSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid acceptance token" }, { status: 400 });
    }

    const existing = await prisma.clinicContract.findUnique({
      where: { acceptanceToken: parsed.data.token },
    });

    if (!existing) {
      return NextResponse.json({ error: "Contract not found" }, { status: 404 });
    }

    let alreadyAccepted =
      existing.status === "ACCEPTED" || existing.status === "PAID" || existing.status === "PROVISIONED";

    let updated = existing;
    if (!alreadyAccepted) {
      const updateResult = await prisma.clinicContract.updateMany({
        where: {
          id: existing.id,
          status: { notIn: ["ACCEPTED", "PAID", "PROVISIONED"] },
        },
        data: {
          status: "ACCEPTED",
          acceptedAt: new Date(),
          acceptedByIp: clientIp,
        },
      });
      if (updateResult.count === 0) {
        alreadyAccepted = true;
      } else {
        updated =
          (await prisma.clinicContract.findUnique({ where: { id: existing.id } })) || {
            ...existing,
            status: "ACCEPTED",
            acceptedAt: new Date(),
            acceptedByIp: clientIp,
          };
      }
    }

    if (!alreadyAccepted) {
      sendTelegramAlert({
        eventType: "CONTRACT_ACCEPTED",
        clinicName: updated.clinicName,
        phone: updated.doctorPhone,
        email: updated.doctorEmail,
        detectedProblem: updated.detectedProblems || "Clinic Service Agreement Accepted",
        metadata: {
          SetupFee: `₹${updated.setupFeeInr}`,
          MonthlyMaintenance: `₹${updated.monthlyFeeInr}/mo (${updated.monthlyPlanId})`,
        },
      }).catch(() => {});
    }

    const { acceptedByIp: _ip, leadEntityId: _leadId, ...safeContract } = updated;

    return NextResponse.json({
      success: true,
      alreadyAccepted,
      contract: safeContract,
      splitBilling: {
        setupOrderPayload: {
          planId: "setup-service",
          planName: "Done-For-You Clinic Setup",
          amount: updated.setupFeeInr * 100,
          currency: "INR",
          customerEmail: updated.doctorEmail,
          customerPhone: updated.doctorPhone,
          customerName: updated.doctorName,
          businessName: updated.clinicName,
          notes: {
            contractId: updated.id,
            acceptanceToken: updated.acceptanceToken,
            billingStage: "SETUP_FEE",
          },
        },
        maintenanceSubscriptionPayload: {
          planId: updated.monthlyPlanId,
          contractId: updated.id,
          acceptanceToken: updated.acceptanceToken,
          customerEmail: updated.doctorEmail,
          customerPhone: updated.doctorPhone,
          customerName: updated.doctorName,
          businessName: updated.clinicName,
        },
      },
    });
  } catch (error: unknown) {
    console.error("[Contracts Accept POST]", error);
    return NextResponse.json({ error: "Failed to accept contract" }, { status: 500 });
  }
}
