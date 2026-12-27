import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { z } from "zod";
import { isFounderAuthenticated } from "@/lib/founder-auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const SendOutreachSchema = z.object({
  leadEntityId: z.string().optional(),
  clinicName: z.string().min(1),
  doctorName: z.string().optional().default("Doctor"),
  recipientEmail: z.string().email().optional().or(z.literal("")),
  recipientPhone: z.string().optional().default(""),
  socialHandle: z.string().optional().default(""),
  channel: z.enum(["email", "whatsapp", "instagram_dm", "linkedin", "all"]).default("all"),
  subject: z.string().optional(),
  emailBody: z.string().optional(),
  whatsappText: z.string().optional(),
  socialDraft: z.string().optional(),
});

function buildWaMeUrl(phone: string, text: string): string {
  const digits = phone.replace(/\D/g, "");
  if (!digits) return "";
  const formatted = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${formatted}?text=${encodeURIComponent(text)}`;
}

export async function POST(req: NextRequest) {
  const isAuth = await isFounderAuthenticated();
  if (!isAuth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = SendOutreachSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid outreach request", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const {
      leadEntityId,
      clinicName,
      doctorName,
      recipientEmail,
      recipientPhone,
      socialHandle,
      channel,
      subject,
      emailBody,
      whatsappText,
      socialDraft,
    } = parsed.data;

    // 1. DPDP Compliance: Check OptOutLog & suppressed LeadEntity before dispatching any outreach
    if (leadEntityId) {
      const leadRecord = await prisma.leadEntity.findUnique({
        where: { id: leadEntityId },
        select: { crmStage: true },
      }).catch(() => null);
      if (leadRecord?.crmStage === "suppressed") {
        return NextResponse.json(
          {
            success: false,
            optedOut: true,
            status: "OPT_OUT",
            reason: "Lead is marked as suppressed in CRM.",
          },
          { status: 200 }
        );
      }
    }

    const phoneDigits = recipientPhone.replace(/\D/g, "").slice(-10);
    if (phoneDigits) {
      const optOut = await prisma.optOutLog.findFirst({
        where: { customerPhone: { contains: phoneDigits } },
      });
      if (optOut) {
        if (leadEntityId) {
          await prisma.outreachSequence.create({
            data: {
              leadEntityId,
              channel: channel === "all" ? "email" : channel,
              draftSubject: subject || `Docodo for ${clinicName}`,
              draftBody: emailBody || whatsappText || "",
              recipientAddress: recipientEmail || recipientPhone,
              status: "OPT_OUT",
              optOut: true,
              errorMessage: "Recipient is present in OptOutLog (DPDP compliance).",
            },
          });
        }
        return NextResponse.json(
          {
            success: false,
            optedOut: true,
            status: "OPT_OUT",
            reason: "Recipient has opted out in OptOutLog.",
          },
          { status: 200 }
        );
      }
    }

    const finalSubject = subject || `Eliminate missed OPD calls & no-shows at ${clinicName}`;
    const finalEmailBody =
      emailBody ||
      `Hi ${doctorName},\n\nDocodo.in helps ${clinicName} automate patient bookings, 24h WhatsApp reminders, and 0% commission direct UPI payments.\n\nReply here to schedule a quick 10-minute walkthrough.\n\nBest,\nAmeya Kshirsagar\nDocodo.in`;

    const finalWaText =
      whatsappText ||
      `Hi ${doctorName}, I'm Ameya from Docodo.in. We help clinics like ${clinicName} eliminate missed calls & patient no-shows with a 24x7 WhatsApp AI receptionist & direct /book page (0% commission). Open to a quick demo?`;

    const finalSocialDraft =
      socialDraft ||
      `Hi ${doctorName}! Saw ${clinicName}'s page — we help clinics cut no-shows & missed calls with automated WhatsApp reminders + direct booking links. Can I send a 60-sec walkthrough?`;

    const waMeLink = buildWaMeUrl(recipientPhone, finalWaText);

    // 2. Dispatch Email via Resend free tier if configured & requested
    let emailStatus: "SENT" | "QUEUED" | "SKIPPED" = "SKIPPED";
    let emailError: string | null = null;

    if ((channel === "email" || channel === "all") && recipientEmail) {
      const resendKey = process.env.RESEND_API_KEY;
      if (resendKey) {
        try {
          const resend = new Resend(resendKey);
          const { error } = await resend.emails.send({
            from: process.env.OUTREACH_FROM_EMAIL || "Ameya at Docodo <founder@docodo.in>",
            to: [recipientEmail],
            subject: finalSubject,
            text: finalEmailBody,
          });
          if (error) {
            console.error("[Founder Outreach] Resend email error:", error);
            emailStatus = "QUEUED";
            emailError = "Email send failed — saved as queued draft.";
          } else {
            emailStatus = "SENT";
          }
        } catch (err: unknown) {
          console.error("[Founder Outreach] Email dispatch exception:", err);
          emailStatus = "QUEUED";
          emailError = "Email send failed — saved as queued draft.";
        }
      } else {
        emailStatus = "QUEUED";
        emailError = "RESEND_API_KEY not configured — saved as queued draft.";
      }

      if (leadEntityId) {
        await prisma.outreachSequence.create({
          data: {
            leadEntityId,
            channel: "email",
            draftSubject: finalSubject,
            draftBody: finalEmailBody,
            recipientAddress: recipientEmail,
            status: emailStatus,
            sentAt: emailStatus === "SENT" ? new Date() : null,
            errorMessage: emailError,
          },
        });
      }
    }

    // 3. Log 1-click safe WhatsApp & Social DM drafts (never auto-spamming cold DMs)
    if (leadEntityId && (channel === "whatsapp" || channel === "all") && recipientPhone) {
      await prisma.outreachSequence.create({
        data: {
          leadEntityId,
          channel: "whatsapp",
          draftSubject: "1-Click WhatsApp Outreach Draft",
          draftBody: finalWaText,
          recipientAddress: recipientPhone,
          status: "APPROVAL_REQUIRED",
          metadata: { waMeLink },
        },
      });
    }

    if (leadEntityId && (channel === "instagram_dm" || channel === "linkedin" || channel === "all") && socialHandle) {
      const resolvedSocialChannel =
        channel === "linkedin" || socialHandle.toLowerCase().includes("linkedin.com")
          ? "linkedin"
          : "instagram_dm";
      await prisma.outreachSequence.create({
        data: {
          leadEntityId,
          channel: resolvedSocialChannel,
          draftSubject: "1-Click Social DM Draft",
          draftBody: finalSocialDraft,
          recipientAddress: socialHandle,
          status: "APPROVAL_REQUIRED",
        },
      });
    }

    return NextResponse.json({
      success: true,
      email: {
        status: emailStatus,
        recipient: recipientEmail || null,
        subject: finalSubject,
        error: emailError,
      },
      whatsapp: {
        waMeLink,
        draft: finalWaText,
      },
      social: {
        handle: socialHandle || null,
        draft: finalSocialDraft,
      },
    });
  } catch (error: unknown) {
    console.error("[Founder Send Outreach]", error);
    return NextResponse.json({ error: "Failed to process outreach" }, { status: 500 });
  }
}
