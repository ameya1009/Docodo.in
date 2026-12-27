import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { createPublicBooking } from "@/lib/actions/booking";
import { checkRateLimitAsync } from "@/lib/rate-limit";
import { extractAgentToken, verifyAgentAccessToken, isAiAgent } from "@/lib/ai-agents/registry";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    const apiKey = req.headers.get("x-api-key");
    const agentToken = extractAgentToken(req.headers);
    const { searchParams } = new URL(req.url);
    const slug = searchParams.get("slug");
    const date = searchParams.get("date");

    const requestedBizId = searchParams.get("businessId");

    // 1. DPDP Act 2023 Enforcement: Block AI agents from accessing patient personal data
    if (agentToken || isAiAgent(req.headers)) {
      return NextResponse.json(
        {
          error:
            "Forbidden: AI Agents cannot access customer personal data, booking history, or patient records under the Digital Personal Data Protection Act 2023 (DPDP Act 2023). To check slot capacity and real-time availability, use GET /api/v1/availability.",
          endpoint: "/api/v1/availability",
          compliance: "DPDP_ACT_2023_DATA_MINIMIZATION",
        },
        { status: 403 }
      );
    }

    // 2. Restrict GET /api/v1/bookings exclusively to authenticated merchant sessions
    if (!session?.user?.id) {
      return NextResponse.json(
        {
          error:
            "Unauthorized: An authenticated merchant session is required to view customer booking records.",
        },
        { status: 401 }
      );
    }

    const biz = await prisma.business.findFirst({
      where: {
        ownerId: session.user.id,
        ...(requestedBizId ? { id: requestedBizId } : slug ? { slug } : {}),
      },
      select: { id: true },
    });

    if (!biz) {
      return NextResponse.json(
        { error: "No business found for this authenticated merchant." },
        { status: 404 }
      );
    }

    const businessId = biz.id;

    const bookings = await prisma.booking.findMany({
      where: {
        businessId,
        ...(date ? { date } : {}),
      },
      include: {
        service: { select: { name: true, price: true, duration: true } },
      },
      orderBy: { date: "desc" },
      take: 50,
    });

    return NextResponse.json({
      data: bookings,
      count: bookings.length,
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error("[API v1 Bookings GET Error]", err);
    return NextResponse.json(
      { error: "Internal server error fetching bookings" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "client";
    const agentToken = extractAgentToken(req.headers);

    let isVerifiedAgent = false;
    let agentPayload: any = null;

    if (agentToken) {
      const verification = verifyAgentAccessToken(agentToken);
      if (!verification.valid) {
        return NextResponse.json(
          { error: `Unauthorized AI Agent: ${verification.error}` },
          { status: 401 }
        );
      }
      isVerifiedAgent = true;
      agentPayload = verification.payload;

      const scopes = Array.isArray(agentPayload?.scopes) ? agentPayload.scopes : [];
      if (!scopes.includes("book:appointments")) {
        return NextResponse.json(
          {
            error: "Forbidden: Agent token lacks required 'book:appointments' scope.",
            requiredScope: "book:appointments",
          },
          { status: 403 }
        );
      }
    } else if (isAiAgent(req.headers)) {
      // Compulsory AI Agent Registration Mark (DAAMP-2026)
      return NextResponse.json(
        {
          error:
            "Mandatory AI Agent Registration Required: All AI models, crawlers, and autonomous agents must register at /api/ai-agents/register to obtain an agent access token before booking appointments.",
          registrationUrl: "/api/ai-agents/register",
          protocol: "Docodo Autonomous Agent Mandatory Protocol (DAAMP-2026)",
        },
        { status: 401 }
      );
    }

    // Verified AI Agents with elevated scope get 60 req/min; unverified/anonymous web clients get 10 req/min
    const rateLimitConfig =
      isVerifiedAgent && agentPayload?.scopes?.includes("book:appointments")
        ? { maxTokens: 60, intervalMs: 60000 }
        : isVerifiedAgent
        ? { maxTokens: 30, intervalMs: 60000 }
        : { maxTokens: 10, intervalMs: 60000 };

    const rlIp = await checkRateLimitAsync(`api_v1_bookings_ip_${ip}`, rateLimitConfig);
    if (!rlIp.allowed) {
      return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
    }

    if (isVerifiedAgent && agentPayload?.agentId) {
      const rlAgent = await checkRateLimitAsync(`api_v1_bookings_agent_${agentPayload.agentId}`, rateLimitConfig);
      if (!rlAgent.allowed) {
        return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
      }
    }

    const body = await req.json();

    const bizIdentifier = typeof body?.businessId === "string" && body.businessId.trim()
      ? body.businessId.trim()
      : typeof body?.slug === "string" && body.slug.trim()
      ? body.slug.trim()
      : "";

    if (bizIdentifier) {
      const rlBiz = await checkRateLimitAsync(`api_v1_bookings_biz_${bizIdentifier}`, {
        maxTokens: 60,
        intervalMs: 60000,
      });
      if (!rlBiz.allowed) {
        return NextResponse.json(
          { error: "Rate limit exceeded for this clinic" },
          { status: 429 }
        );
      }
    }

    const booking = await createPublicBooking(body);

    return NextResponse.json({
      success: true,
      data: booking,
      ...(isVerifiedAgent ? { agentId: agentPayload?.agentId, agentName: agentPayload?.agentName } : {}),
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error("[API v1 Bookings POST Error]", err);
    return NextResponse.json(
      { error: "Failed to create booking via API v1" },
      { status: 400 }
    );
  }
}
