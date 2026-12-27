"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { checkRateLimitAsync } from "@/lib/rate-limit";
import { sendTelegramAlert } from "@/lib/telegram";

const PublicEnquirySchema = z.object({
  businessId: z.string().min(1, "Business ID is required"),
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80, "Name is too long"),
  phone: z
    .string()
    .trim()
    .refine((val) => val.replace(/\D/g, "").length >= 10, "Valid 10-digit mobile number is required"),
  serviceName: z.string().trim().max(120).optional(),
  message: z.string().trim().max(1000).optional(),
});

const ClinicDemoWalkthroughSchema = z.object({
  doctorName: z.string().trim().min(2, "Doctor name is required").max(80),
  clinicName: z.string().trim().max(120).optional().default(""),
  specialty: z.string().trim().min(2, "Specialty is required").max(80),
  phone: z
    .string()
    .trim()
    .refine((val) => val.replace(/\D/g, "").length >= 10, "Valid 10-digit mobile number is required"),
  preferredTime: z.string().trim().min(2, "Preferred callback window is required").max(80),
  consultationRooms: z.string().trim().max(20).optional(),
});

export async function createPublicEnquiry(rawInput: {
  businessId: string;
  name: string;
  phone: string;
  serviceName?: string;
  message?: string;
}) {
  const parsed = PublicEnquirySchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message || "Invalid enquiry input.");
  }
  const { businessId, name, phone, serviceName, message } = parsed.data;

  const rateLimit = await checkRateLimitAsync(`enquiry:${businessId}:${phone.trim()}`, {
    maxTokens: 5,
    intervalMs: 60_000,
  });
  if (!rateLimit.allowed) {
    throw new Error("Too many enquiry submissions. Please wait a minute before submitting again.");
  }

  const business = await prisma.business.findUnique({
    where: { id: businessId, isPublished: true },
    select: { id: true, slug: true },
  });

  if (!business) {
    throw new Error("Business not found or not accepting enquiries.");
  }

  const enquiry = await prisma.enquiry.create({
    data: {
      businessId,
      name: name.trim(),
      phone: phone.trim(),
      serviceName: serviceName?.trim() || null,
      message: message?.trim() || null,
      status: "NEW",
    },
  });

  // Also upsert into customer CRM
  try {
    await prisma.customer.upsert({
      where: {
        businessId_phone: {
          businessId,
          phone: phone.trim(),
        },
      },
      update: {
        name: name.trim(),
      },
      create: {
        businessId,
        name: name.trim(),
        phone: phone.trim(),
        source: "ENQUIRY",
        tags: JSON.stringify(["Enquiry Lead"]),
      },
    });
  } catch (crmErr) {
    console.warn("[CRM] Enquiry customer upsert notice:", crmErr);
  }

  revalidatePath(`/book/${business.slug}`);
  revalidatePath("/dashboard");

  return { success: true, enquiryId: enquiry.id };
}

export async function getBusinessEnquiries() {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");

  const business = await prisma.business.findFirst({
    where: { ownerId: session.user.id },
    select: { id: true },
  });

  if (!business) return [];

  return prisma.enquiry.findMany({
    where: { businessId: business.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
}

export async function updateEnquiryStatus(
  enquiryId: string,
  status: "NEW" | "CONTACTED" | "BOOKED" | "LOST"
) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");

  const enquiry = await prisma.enquiry.findUnique({
    where: { id: enquiryId },
    include: { business: true },
  });

  if (!enquiry || enquiry.business.ownerId !== session.user.id) {
    throw new Error("Forbidden: you do not have access to this enquiry.");
  }

  const updated = await prisma.enquiry.update({
    where: { id: enquiryId },
    data: { status },
  });

  revalidatePath("/dashboard");
  return updated;
}

export async function requestClinicDemoWalkthrough(formData: {
  doctorName: string;
  clinicName: string;
  specialty: string;
  phone: string;
  preferredTime: string;
  consultationRooms?: string;
}) {
  const parsed = ClinicDemoWalkthroughSchema.safeParse(formData);
  if (!parsed.success) {
    throw new Error(
      parsed.error.issues[0]?.message ||
        "Doctor name and valid mobile number are required for the live demo walkthrough."
    );
  }
  const { doctorName, clinicName, specialty, phone, preferredTime, consultationRooms } = parsed.data;

  // Rate limit demo submissions per phone
  const rateLimit = await checkRateLimitAsync(`demo_walkthrough:${phone}`, {
    maxTokens: 3,
    intervalMs: 60_000,
  });
  if (!rateLimit.allowed) {
    throw new Error("A demo callback has already been requested for this number. Our doctor onboarding team will call you shortly.");
  }

  // Corporate platform demo isolation: do not attach marketing leads to arbitrary merchant tenants
  let platformBiz = await prisma.business.findFirst({
    where: { slug: "docodo-corporate" },
    select: { id: true },
  });

  if (!platformBiz) {
    // Find admin user or first owner to associate corporate platform container
    const adminUser = (await prisma.user?.findFirst?.({
      where: { email: "demo@docodo.in" },
      select: { id: true },
    })) || (await prisma.user?.findFirst?.({ select: { id: true } }));

    if (adminUser && prisma.business?.create) {
      platformBiz = await prisma.business.create({
        data: {
          slug: "docodo-corporate",
          name: "Docodo Technologies Corporate",
          industry: "technology",
          ownerId: adminUser.id,
          isPublished: false,
          phone: "+919284310604",
          email: "ameyakshirsagar@docodo.in",
        },
        select: { id: true },
      });
    }
  }

  if (platformBiz) {
    await prisma.enquiry.create({
      data: {
        businessId: platformBiz.id,
        name: `${doctorName} (${clinicName || specialty})`,
        phone,
        serviceName: `Live Demo: ${specialty}`,
        message: `Specialty: ${specialty} | Rooms: ${consultationRooms || "1"} | Preferred Window: ${preferredTime}`,
        status: "NEW",
      },
    });
  }

  // Persist into omnichannel LeadEntity table for centralized growth CRM tracking
  if (prisma.leadEntity?.create) {
    await prisma.leadEntity.create({
      data: {
        canonicalName: `${doctorName} (${clinicName || specialty})`,
        normalizedPhone: phone,
        industry: "healthcare",
        category: specialty,
        crmStage: "demo",
        primarySource: "clinic_demo_walkthrough",
        notes: `Rooms: ${consultationRooms || "1"} | Preferred Window: ${preferredTime}`,
      },
    });
  }

  // Dispatch instant internal email alert to sales (ameyakshirsagar@docodo.in) via Resend
  const { sendAdminNotification } = await import("@/lib/notifications");
  await sendAdminNotification("ENQUIRY", {
    type: "CLINIC_DEMO_WALKTHROUGH",
    doctorName,
    clinicName: clinicName || specialty,
    specialty,
    phone,
    preferredTime,
    consultationRooms: consultationRooms || "1",
    submittedAt: new Date().toISOString(),
  });

  // Fire non-blocking instant Telegram alert for immediate founder follow-up
  void sendTelegramAlert({
    eventType: "DEMO_LEAD_CAPTURED",
    clinicName: clinicName || `${doctorName} (${specialty})`,
    phone,
    metadata: {
      doctorName,
      specialty,
      preferredTime,
      consultationRooms: consultationRooms || "1",
    },
  }).catch((err) => {
    console.warn("[Telegram Alert] DEMO_LEAD_CAPTURED failed:", err);
  });

  return {
    success: true,
    message: `Thank you, ${doctorName}! Our clinical specialist will call you at ${phone} during your preferred window (${preferredTime}) for your live 1-on-1 walkthrough.`,
  };
}

// Export alias for action naming convention
export const requestClinicDemoWalkthroughAction = requestClinicDemoWalkthrough;
