"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";

import { checkRateLimit } from "@/lib/rate-limit";

export async function createPublicEnquiry(rawInput: {
  businessId: string;
  name: string;
  phone: string;
  serviceName?: string;
  message?: string;
}) {
  const { businessId, name, phone, serviceName, message } = rawInput;

  if (!businessId || !name?.trim() || !phone?.trim()) {
    throw new Error("Name and Phone are required to send an enquiry.");
  }

  const rateLimit = checkRateLimit(`enquiry:${businessId}:${phone.trim()}`, {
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
  const { doctorName, clinicName, specialty, phone, preferredTime, consultationRooms } = formData;

  if (!doctorName?.trim() || !phone?.trim()) {
    throw new Error("Doctor name and mobile number are required for the live demo walkthrough.");
  }

  // Rate limit demo submissions per phone
  const rateLimit = checkRateLimit(`demo_walkthrough:${phone.trim()}`, {
    maxTokens: 3,
    intervalMs: 60_000,
  });
  if (!rateLimit.allowed) {
    throw new Error("A demo callback has already been requested for this number. Our doctor onboarding team will call you shortly.");
  }

  try {
    // Corporate platform demo isolation: do not attach marketing leads to arbitrary merchant tenants
    let platformBiz = await prisma.business.findFirst({
      where: { slug: "docodo-corporate" },
      select: { id: true },
    });

    if (!platformBiz) {
      // Find admin user or first owner to associate corporate platform container
      const adminUser = await prisma.user.findFirst({
        where: { email: "demo@docodo.in" },
        select: { id: true },
      }) || await prisma.user.findFirst({ select: { id: true } });

      if (adminUser) {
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
        }).catch(() => null);
      }
    }

    if (platformBiz) {
      await prisma.enquiry.create({
        data: {
          businessId: platformBiz.id,
          name: `${doctorName.trim()} (${clinicName.trim() || specialty})`,
          phone: phone.trim(),
          serviceName: `Live Demo: ${specialty}`,
          message: `Specialty: ${specialty} | Rooms: ${consultationRooms || "1"} | Preferred Window: ${preferredTime}`,
          status: "NEW",
        },
      });
    }

    // Persist into omnichannel LeadEntity table for centralized growth CRM tracking
    await prisma.leadEntity.create({
      data: {
        canonicalName: `${doctorName.trim()} (${clinicName.trim() || specialty})`,
        normalizedPhone: phone.trim(),
        industry: "healthcare",
        category: specialty.trim(),
        crmStage: "demo",
        primarySource: "clinic_demo_walkthrough",
        notes: `Rooms: ${consultationRooms || "1"} | Preferred Window: ${preferredTime}`,
      },
    }).catch(() => null);

    // Dispatch instant internal email alert to sales (ameyakshirsagar@docodo.in) via Resend
    const { sendAdminNotification } = await import("@/lib/notifications");
    await sendAdminNotification("ENQUIRY", {
      type: "CLINIC_DEMO_WALKTHROUGH",
      doctorName: doctorName.trim(),
      clinicName: clinicName.trim() || specialty,
      specialty: specialty.trim(),
      phone: phone.trim(),
      preferredTime: preferredTime.trim(),
      consultationRooms: consultationRooms || "1",
      submittedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.warn("[Demo Walkthrough] Enquiry processing notice:", err);
  }

  return {
    success: true,
    message: `Thank you, ${doctorName}! Our clinical specialist will call you at ${phone} during your preferred window (${preferredTime}) for your live 1-on-1 walkthrough.`,
  };
}

// Export alias for action naming convention
export const requestClinicDemoWalkthroughAction = requestClinicDemoWalkthrough;
