import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { createAgentToken, AGENT_TOKEN_TTL_SECONDS, DEFAULT_AGENT_SCOPES } from "@/lib/ai-agents/registry";
import { checkRateLimitAsync } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const ALLOWED_AGENT_SCOPES = new Set<string>(DEFAULT_AGENT_SCOPES);

export async function GET() {
  return NextResponse.json({
    protocol: "Docodo Autonomous Agent Mandatory Protocol (DAAMP-2026)",
    version: "1.0.0",
    description:
      "All autonomous AI agents, web crawlers, LLM assistants, and robotic booking delegates must register before querying Docodo storefronts, clinical schedules, or booking APIs.",
    registrationEndpoint: "/api/ai-agents/register",
    authEndpoint: "/api/ai-agents/auth",
    tokenSpecification: "Stateless HMAC-SHA256 Token (docodo_agy_<base64url>.<signature>)",
    tokenValidity: "7 days",
    defaultRateLimit: "30 requests / minute",
    compliance: {
      framework: "DPDP Act 2023 (Digital Personal Data Protection Act, India)",
      patientDataPrivacy: "Zero PHI exposure without verified merchant & agent cryptographic keys",
      zeroCommission: "0% commission fee architecture on all appointments & direct UPI settlements",
    },
    requiredPayload: {
      agentName: "string (e.g., 'Siri-Health-Assistant', 'Perplexity-Clinical-Bot')",
      modelProvider: "string (e.g., 'OpenAI', 'Anthropic', 'Google', 'Custom')",
      operatorEmail: "string (valid contact email of bot operator)",
      purpose: "string (optional description of agent usage)",
    },
    documentationUrls: ["/llms.txt", "/llms-full.txt"],
  });
}

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "unknown";
    const rl = await checkRateLimitAsync(`ai_agent_reg_${ip}`, { maxTokens: 20, intervalMs: 60_000 });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Agent registration rate limit exceeded. Max 20 requests per minute." },
        { status: 429, headers: { "Retry-After": String(Math.ceil(rl.resetInMs / 1000)) } }
      );
    }

    let body: any;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON body provided in registration request." },
        { status: 400 }
      );
    }

    const { agentName, modelProvider, operatorEmail, purpose, requestedScopes } = body || {};

    if (!agentName || typeof agentName !== "string" || !agentName.trim()) {
      return NextResponse.json(
        { error: "Validation failed: 'agentName' is required." },
        { status: 400 }
      );
    }

    if (!modelProvider || typeof modelProvider !== "string" || !modelProvider.trim()) {
      return NextResponse.json(
        { error: "Validation failed: 'modelProvider' is required (e.g., 'OpenAI', 'Anthropic', 'Google', 'Custom')." },
        { status: 400 }
      );
    }

    if (
      !operatorEmail ||
      typeof operatorEmail !== "string" ||
      !operatorEmail.includes("@") ||
      !operatorEmail.includes(".")
    ) {
      return NextResponse.json(
        { error: "Validation failed: 'operatorEmail' must be a valid email address." },
        { status: 400 }
      );
    }

    const agentId = `agy_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
    const filteredScopes = Array.isArray(requestedScopes)
      ? requestedScopes.filter((s: unknown): s is string => typeof s === "string" && ALLOWED_AGENT_SCOPES.has(s))
      : [];
    const scopes = filteredScopes.length > 0 ? filteredScopes : [...DEFAULT_AGENT_SCOPES];

    const token = createAgentToken({
      agentId,
      agentName: agentName.trim(),
      modelProvider: modelProvider.trim(),
      operatorEmail: operatorEmail.trim().toLowerCase(),
      purpose: typeof purpose === "string" ? purpose.trim() : "Autonomous healthcare and service booking integration",
      scopes,
    });

    return NextResponse.json(
      {
        status: "registered",
        agentId,
        agentName: agentName.trim(),
        modelProvider: modelProvider.trim(),
        operatorEmail: operatorEmail.trim().toLowerCase(),
        agentAccessToken: token,
        tokenType: "Bearer",
        expiresIn: AGENT_TOKEN_TTL_SECONDS,
        scopes,
        rateLimit: "30 requests / minute",
        compliance: {
          dpdpCompliant: true,
          regulation: "Digital Personal Data Protection Act 2023 (India)",
          protocol: "Docodo Autonomous Agent Mandatory Protocol (DAAMP-2026)",
        },
        usageInstructions: {
          header: "Authorization: Bearer <agentAccessToken>",
          alternativeHeader: "x-agent-token: <agentAccessToken>",
          docs: "https://docodo.in/llms.txt",
        },
      },
      { status: 201 }
    );
  } catch (err: any) {
    console.error("[AI Agent Register Error]", err);
    return NextResponse.json(
      { error: "Internal error during agent registration" },
      { status: 500 }
    );
  }
}
