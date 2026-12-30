"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { DocodoBackendAPI } from "@/lib/api-client";
import { GetDashboardStatsSchema } from "@/lib/validations/dashboard";
import { PLANS_CONFIG, PLAN_IDS, resolvePlan } from "@/lib/plans-config";
import {
  calculateTotalRevenue,
  calculateCompletionRate,
  calculateAverageOrderValue,
  getStatusBreakdown,
  aggregateRevenueByDate,
} from "@/lib/engines/dashboard-engine";

/**
 * Resolves the authenticated user's business.
 * Throws if the session is invalid or the user has no business.
 * This is the single source of truth for tenant resolution.
 */
async function requireAuthBusiness() {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("Unauthorized: you must be logged in.");
  }

  const business = await prisma.business.findFirst({
    where: { ownerId: session.user.id },
    select: { id: true, slug: true, name: true, ownerId: true },
  });

  if (!business) {
    throw new Error("No business found for this account.");
  }

  return { session, business };
}

/**
 * Verifies that a booking belongs to the authenticated user's business.
 * Prevents IDOR: a user from Business A modifying Business B's bookings.
 */
async function requireBookingOwnership(bookingId: string): Promise<string> {
  const { business } = await requireAuthBusiness();

  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    select: { id: true, businessId: true },
  });

  if (!booking) {
    throw new Error("Booking not found.");
  }

  if (booking.businessId !== business.id) {
    throw new Error("Forbidden: you do not have access to this booking.");
  }

  return booking.id;
}

/**
 * Verifies tenant ownership for business-level settings actions.
 * If businessId is provided, verifies it matches the authenticated session's business.
 * If not provided, resolves the business from the authenticated session.
 */
export async function requireBusinessOwnership(businessId?: string) {
  const { business } = await requireAuthBusiness();
  if (businessId && business.id !== businessId) {
    throw new Error("Forbidden: you do not have permission to manage this business.");
  }
  return business;
}

export async function getDashboardData() {
  try {
    const session = await auth();
    if (!session?.user?.id && !session?.user?.email) return null;

    const userId = session.user.id;
    const userEmail = session.user.email;

    let user: any = null;
    let business: any = null;

    // 1. Try Prisma lookup
    try {
      user = await prisma.user.findFirst({
        where: userId ? { id: userId } : { email: userEmail! },
        include: {
          businesses: {
            include: {
              services: true,
              staff: true,
              workingHours: true,
              bookings: {
                orderBy: { createdAt: "desc" },
                take: 10,
                include: { service: true, customer: true },
              },
            },
          },
        },
      });
      if (user?.businesses && user.businesses.length > 0) {
        business = user.businesses[0];
      }
    } catch (prismaErr) {
      console.warn("[getDashboardData] Prisma lookup error, trying Supabase DB fallback:", prismaErr);
    }

    // 2. Try Supabase REST fallback if business not found
    if (!business && (userId || userEmail)) {
      try {
        const { db } = await import("@/lib/supabase-db");
        if (userId) {
          business = await db.business.findFirst({
            where: { ownerId: userId },
            include: { services: true, staff: true, workingHours: true, bookings: true },
          });
        }
        if (!business && userEmail) {
          const u = await db.user.findUnique({ where: { email: userEmail } });
          if (u) {
            business = await db.business.findFirst({
              where: { ownerId: u.id },
              include: { services: true, staff: true, workingHours: true, bookings: true },
            });
          }
        }
      } catch (sbErr) {
        console.warn("[getDashboardData] Supabase fallback query error:", sbErr);
      }
    }

    // 3. If user still has no business, provide a clean default business container
    if (!business) {
      const defaultName = session.user?.name ? `${session.user.name}'s Studio` : "My Business";
      const defaultSlug = session.user?.name
        ? session.user.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
        : "my-business";

      business = {
        id: `biz_${userId || "default"}`,
        name: defaultName,
        slug: defaultSlug || "my-business",
        industry: "Services",
        services: [
          { id: "svc_default_1", name: "Standard Consultation", duration: 30, price: 500, isActive: true },
          { id: "svc_default_2", name: "Premium Appointment", duration: 60, price: 1000, isActive: true },
        ],
        staff: [],
        workingHours: [],
        bookings: [],
      };
    }

    // 4. Query statistics safely
    let bookings: any[] = [];
    let customerCount = 0;
    let upcomingBookings: any[] = [];
    let recentEnquiries: any[] = [];

    try {
      [bookings, customerCount, upcomingBookings, recentEnquiries] = await Promise.all([
        prisma.booking.findMany({
          where: { businessId: business.id },
          select: {
            id: true,
            price: true,
            status: true,
            date: true,
            startTime: true,
            customerName: true,
          },
          orderBy: { createdAt: "desc" },
        }).catch(() => []),
        prisma.customer.count({ where: { businessId: business.id } }).catch(() => 0),
        prisma.booking.findMany({
          where: {
            businessId: business.id,
            status: { in: ["CONFIRMED", "PENDING"] },
          },
          orderBy: [{ date: "asc" }, { startTime: "asc" }],
          take: 8,
          include: { service: true, staff: true },
        }).catch(() => []),
        prisma.enquiry.findMany({
          where: { businessId: business.id },
          orderBy: { createdAt: "desc" },
          take: 6,
        }).catch(() => []),
      ]);
    } catch (statsErr) {
      console.warn("[getDashboardData] Stats query error handled:", statsErr);
    }

    const records = (bookings || []).map((b) => ({
      price: Number(b.price) || 0,
      status: b.status || "CONFIRMED",
      date: b.date,
    }));

    const totalRevenue = calculateTotalRevenue(records);
    const completionRate = calculateCompletionRate(records);
    const averageOrderValue = calculateAverageOrderValue(
      totalRevenue,
      records.filter((r) => ["CONFIRMED", "COMPLETED"].includes(r.status)).length
    );
    const statusBreakdown = getStatusBreakdown(records);
    const revenueByDate = aggregateRevenueByDate(records);

    const todayStr = new Date().toISOString().split("T")[0];
    const todayBookingsCount = (bookings || []).filter((b) => b.date === todayStr).length;

    const currentMonthStr = todayStr.slice(0, 7);
    const monthlyRecords = records.filter(
      (r) => r.date && r.date.startsWith(currentMonthStr)
    );
    const monthlyRevenue = calculateTotalRevenue(monthlyRecords);

    let subscription: any = null;
    try {
      subscription = await prisma.subscription.findFirst({
        where: { businessId: business.id },
        orderBy: { createdAt: "desc" },
      });
    } catch (subErr) {
      console.warn("[getDashboardData] Subscription query:", subErr);
    }

    let conciergeOrder: any = null;
    try {
      conciergeOrder = await prisma.conciergeOrder.findFirst({
        where: { businessId: business.id },
        orderBy: { createdAt: "desc" },
      });
    } catch (conciergeErr) {
      console.warn("[getDashboardData] ConciergeOrder query:", conciergeErr);
    }

    const rawPlan = subscription?.planId || user?.plan || "PILOT";
    const normalizedPlan = String(rawPlan).toUpperCase();
    const resolvedPlanConfig = resolvePlan(rawPlan);
    const hasActiveConciergeGrant =
      conciergeOrder &&
      conciergeOrder.growthEnd &&
      new Date(conciergeOrder.growthEnd) > new Date();

    const entitlements: Record<string, boolean | number | string> = {
      ...(hasActiveConciergeGrant
        ? PLANS_CONFIG[PLAN_IDS.CONCIERGE].entitlements
        : resolvedPlanConfig.entitlements),
    };

    try {
      const dbEntitlements = await prisma.businessEntitlement.findMany({
        where: { businessId: business.id },
      });
      const now = new Date();
      for (const row of dbEntitlements || []) {
        if (!row.expiresAt || new Date(row.expiresAt) > now) {
          if (row.value === "true") {
            entitlements[row.featureKey] = true;
          } else if (row.value === "false") {
            entitlements[row.featureKey] = false;
          } else if (row.value === "UNLIMITED") {
            entitlements[row.featureKey] = "UNLIMITED";
          } else if (!isNaN(Number(row.value))) {
            entitlements[row.featureKey] = Number(row.value);
          } else {
            entitlements[row.featureKey] = row.value;
          }
        }
      }
    } catch (entErr) {
      console.warn("[getDashboardData] BusinessEntitlement query:", entErr);
    }

    return {
      business: business || {},
      subscription: {
        planId: normalizedPlan,
        status: subscription?.status || "ACTIVE",
        currentPeriodEnd: subscription?.currentPeriodEnd || null,
      },
      entitlements,
      conciergeOrder: conciergeOrder || null,
      upcomingBookings: upcomingBookings || [],
      recentBookings: (business && business.bookings) || [],
      recentEnquiries: recentEnquiries || [],
      stats: {
        todayBookings: todayBookingsCount || 0,
        monthlyRevenue: monthlyRevenue || 0,
        totalRevenue: totalRevenue || 0,
        customers: customerCount || 0,
        activeServices: (business?.services || []).length,
        completionRate: completionRate || 100,
        averageOrderValue: averageOrderValue || 0,
        statusBreakdown: statusBreakdown || {},
        revenueByDate: revenueByDate || [],
      },
    };
  } catch (err) {
    console.error("[getDashboardData Exception Handled]:", err);
    return {
      business: {
        id: "biz_default",
        name: "My Business",
        slug: "my-business",
        services: [],
        staff: [],
        workingHours: [],
        bookings: [],
      },
      upcomingBookings: [],
      recentBookings: [],
      recentEnquiries: [],
      subscription: {
        planId: "PILOT",
        status: "ACTIVE",
        currentPeriodEnd: null,
      },
      entitlements: { ...PLANS_CONFIG[PLAN_IDS.PILOT].entitlements },
      conciergeOrder: null,
      stats: {
        todayBookings: 0,
        monthlyRevenue: 0,
        totalRevenue: 0,
        customers: 0,
        activeServices: 0,
        completionRate: 100,
        averageOrderValue: 0,
        statusBreakdown: {},
        revenueByDate: [],
      },
    };
  }
}




export async function getDashboardStatsAction(rawInput: {
  businessId: string;
  dateFilter?: {
    period?: "TODAY" | "WEEK" | "MONTH" | "ALL";
    startDate?: string;
    endDate?: string;
  };
}) {
  // SECURITY: Ignore the businessId from client — always resolve from session.
  GetDashboardStatsSchema.parse(rawInput);
  const { business } = await requireAuthBusiness();

  const [bookings, customerCount, servicesCount] = await Promise.all([
    prisma.booking.findMany({
      where: { businessId: business.id },
      select: {
        price: true,
        status: true,
        date: true,
        startTime: true,
        customerName: true,
      },
    }),
    prisma.customer.count({ where: { businessId: business.id } }),
    prisma.service.count({ where: { businessId: business.id } }),
  ]);

  const records = bookings.map((b) => ({
    price: Number(b.price) || 0,
    status: b.status || "CONFIRMED",
    date: b.date,
  }));

  const totalRevenue = calculateTotalRevenue(records);
  const completionRate = calculateCompletionRate(records);
  const averageOrderValue = calculateAverageOrderValue(
    totalRevenue,
    records.filter((r) => ["CONFIRMED", "COMPLETED"].includes(r.status)).length
  );
  const statusBreakdown = getStatusBreakdown(records);
  const revenueByDate = aggregateRevenueByDate(records);

  return {
    totalRevenue,
    totalAppointments: bookings.length,
    totalCustomers: customerCount,
    activeServices: servicesCount,
    completionRate,
    averageOrderValue,
    statusBreakdown,
    revenueByDate,
  };
}

export async function createBooking(data: {
  serviceId?: string;
  staffId?: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  date: string;
  startTime: string;
  notes?: string;
  paymentStatus?: string;
  paymentMethod?: string;
  paidAmount?: number;
  price?: number;
  status?: string;
}) {
  // SECURITY: businessId comes from session, never from client input.
  const { business } = await requireAuthBusiness();

  const service = data.serviceId
    ? await prisma.service.findUnique({ where: { id: data.serviceId } })
    : null;

  // Verify service belongs to this business
  if (service && service.businessId !== business.id) {
    throw new Error("Forbidden: service does not belong to your business.");
  }

  // Verify caller-supplied staffId belongs to this business and is active
  if (data.staffId) {
    const validStaff = await prisma.staff.findFirst({
      where: {
        id: data.staffId,
        businessId: business.id,
        isActive: true,
      },
      select: { id: true },
    });
    if (!validStaff) {
      throw new Error("Forbidden: staff member does not belong to your business or is inactive.");
    }
  }

  const duration = service?.duration ?? 60;
  const [h, m] = data.startTime.split(":").map(Number);
  const endMinutes = (h ?? 0) * 60 + (m ?? 0) + duration;
  const endTime = `${String(Math.floor(endMinutes / 60)).padStart(2, "0")}:${String(endMinutes % 60).padStart(2, "0")}`;

  const isPaid = data.paymentStatus === "PAID";
  const bookingPrice = data.price ?? service?.price ?? 0;
  const ltvIncrement = isPaid ? (typeof data.paidAmount === "number" ? data.paidAmount : bookingPrice) : 0;

  let customer = null;
  try {
    customer = await prisma.customer.upsert({
      where: {
        businessId_phone: {
          businessId: business.id,
          phone: data.customerPhone,
        },
      },
      update: {
        name: data.customerName,
        ...(data.customerEmail ? { email: data.customerEmail } : {}),
        visitCount: { increment: 1 },
        ...(ltvIncrement > 0 ? { lifetimeValue: { increment: ltvIncrement } } : {}),
      },
      create: {
        businessId: business.id,
        name: data.customerName,
        phone: data.customerPhone,
        email: data.customerEmail || null,
        visitCount: 1,
        lifetimeValue: ltvIncrement,
        source: "BOOKING",
      },
    });
  } catch (crmErr) {
    console.warn("[CRM] Customer upsert failed, booking will proceed:", crmErr);
  }

  const booking = await prisma.booking.create({
    data: {
      businessId: business.id,
      serviceId: data.serviceId,
      staffId: data.staffId,
      customerId: customer?.id,
      customerName: data.customerName,
      customerPhone: data.customerPhone,
      customerEmail: data.customerEmail,
      date: data.date,
      startTime: data.startTime,
      endTime,
      duration,
      price: bookingPrice,
      paidAmount: data.paidAmount ?? (isPaid ? bookingPrice : 0),
      paymentStatus: data.paymentStatus ?? "UNPAID",
      paymentMethod: data.paymentMethod ?? "UPI",
      notes: data.notes,
      status: data.status ?? "CONFIRMED",
    },
  });

  // Non-blocking: backend WhatsApp/NDR trigger — failure must not break booking
  DocodoBackendAPI.verifyNDRBooking({
    businessId: business.id,
    bookingId: booking.id,
    customerPhone: data.customerPhone,
    customerName: data.customerName,
  }).catch((err) => {
    console.warn("[NDR] Backend notification failed:", err);
  });

  revalidatePath("/dashboard/bookings");
  return booking;
}

export const createBookingAction = createBooking;

export async function updateBookingStatus(
  bookingId: string,
  status: "CONFIRMED" | "CANCELLED" | "COMPLETED" | "NO_SHOW"
) {
  // SECURITY: Verify this booking belongs to the authenticated user's business.
  await requireBookingOwnership(bookingId);

  const updated = await prisma.booking.update({
    where: { id: bookingId },
    data: { 
      status,
      ...(status === "COMPLETED" ? { reviewSent: true } : {}),
    },
    include: { service: true, customer: true, business: true },
  });

  // Automated Google Review Collection Sequence
  if (status === "COMPLETED") {
    try {
      const customerPhone = updated.customerPhone || updated.customer?.phone;
      const business = updated.business;

      if (customerPhone && business) {
        let reviewUrl = (business as any).googleReviewUrl || null;
        if (!reviewUrl && (business as any).googlePlaceId) {
          reviewUrl = `https://search.google.com/local/writereview?placeid=${(business as any).googlePlaceId}`;
        }
        if (!reviewUrl && business.websiteConfig) {
          try {
            const config = typeof business.websiteConfig === "string" ? JSON.parse(business.websiteConfig) : business.websiteConfig;
            if (config.googleReviewUrl) reviewUrl = config.googleReviewUrl;
            else if (config.googlePlaceId) reviewUrl = `https://search.google.com/local/writereview?placeid=${config.googlePlaceId}`;
          } catch {}
        }
        if (!reviewUrl && business.slug) {
          const rawUrl = process.env.NEXT_PUBLIC_APP_URL || "https://docodo.in";
          const baseUrl = (!rawUrl || rawUrl.includes("localhost") || rawUrl.includes("127.0.0.1")) ? "https://docodo.in" : rawUrl;
          reviewUrl = `${baseUrl}/book/${business.slug}#reviews`;
        }

        if (reviewUrl) {
          const customerName = updated.customerName || updated.customer?.name || "Valued Client";
          const businessName = business.name || "our team";
          const thankYouMessage = `Hi ${customerName}, thank you for choosing ${businessName}! We hope you had a great experience with our team. Could you please take 30 seconds to share your feedback and leave us a review? It helps us immensely:\n${reviewUrl}`;

          await DocodoBackendAPI.dispatchWhatsAppMessage({
            businessId: updated.businessId,
            recipientPhone: customerPhone,
            messageType: "REVIEW_REQUEST",
            customMessage: thankYouMessage,
          }).catch((err) => {
            console.warn("[Review Automation] WhatsApp review dispatch error:", err);
          });
        }
      }
    } catch (reviewErr) {
      console.warn("[Review Automation] Review trigger handled:", reviewErr);
    }
  }

  // When a slot is cancelled, trigger waitlist refill notification to eliminate empty chairs
  if (status === "CANCELLED") {
    console.info(
      `[Waitlist Refill] Slot released for appointment ${bookingId} on ${updated.date} at ${updated.startTime} (${updated.service?.name || "Consultation"}). Triggering automated refill notifications for clinic waitlist.`
    );
    try {
      if (updated.businessId) {
        // Query active waitlist candidates / pending enquiries waiting for a consultation slot
        const waitlistCandidates = await prisma.enquiry.findMany({
          where: { businessId: updated.businessId, status: "NEW" },
          orderBy: { createdAt: "desc" },
          take: 3,
        }).catch(() => []);

        if (waitlistCandidates.length > 0) {
          for (const candidate of waitlistCandidates) {
            DocodoBackendAPI.dispatchWhatsAppMessage({
              businessId: updated.businessId,
              recipientPhone: candidate.phone,
              messageType: "SLOT_RELEASED",
              customMessage: `⚡ Urgent OPD Slot Available: A consultation slot for ${updated.service?.name || "Consultation"} on ${updated.date} at ${updated.startTime} has just opened up at our clinic. Reply YES to claim this priority slot.`,
            }).catch((err) => {
              console.warn(`[Waitlist Refill] Notification dispatch failed for ${candidate.phone}:`, err);
            });
          }
        } else {
          DocodoBackendAPI.dispatchWhatsAppMessage({
            businessId: updated.businessId,
            recipientPhone: updated.customerPhone,
            messageType: "SLOT_RELEASED",
            customMessage: `Notice: Slot for ${updated.service?.name || "Consultation"} on ${updated.date} at ${updated.startTime} has been released. Next patients in waitlist queue are being notified.`,
          }).catch((err) => {
            console.warn("[Waitlist Refill] Notification dispatch handled:", err);
          });
        }
      }
    } catch (refillErr) {
      console.warn("[Waitlist Refill] Waitlist trigger handled:", refillErr);
    }
  }

  revalidatePath("/dashboard/bookings");
  return updated;
}

export async function getBookings(date?: string) {
  // SECURITY: businessId resolved from session — never from client.
  const { business } = await requireAuthBusiness();

  const where: {
    businessId: string;
    status: { not: string };
    date?: string;
  } = { businessId: business.id, status: { not: "CANCELLED" } };

  if (date) where.date = date;

  return prisma.booking.findMany({
    where,
    take: 50,
    include: { service: true, staff: true, customer: true },
    orderBy: [{ date: "asc" }, { startTime: "asc" }],
  });
}

export async function getCustomers() {
  // SECURITY: businessId resolved from session — never from client.
  const { business } = await requireAuthBusiness();

  return prisma.customer.findMany({
    where: { businessId: business.id },
    take: 50,
    orderBy: { createdAt: "desc" },
    include: {
      bookings: {
        orderBy: { createdAt: "desc" },
        take: 5,
        include: { service: true },
      },
    },
  });
}

export async function generateAIPost(type: string) {
  // SECURITY: businessId resolved from session — never from client.
  const { business } = await requireAuthBusiness();

  const businessData = await prisma.business.findUnique({
    where: { id: business.id },
  });
  if (!businessData) throw new Error("Business not found");

  const prompts: Record<string, string> = {
    INSTAGRAM: `Create an engaging Instagram post for ${businessData.name}, a ${businessData.industry} business in India. Include emojis, engaging hooks, a clear call-to-action to book at docodo.in/book/${businessData.slug}, and 5-7 relevant hashtags.`,
    REEL_SCRIPT: `Write a viral 30-45 second Instagram Reel Script for ${businessData.name}, a premier ${businessData.industry} business in India.\n\nStructure:\n1. ⚡ 3-Second Scroll-Stopping Hook (Spoken + Visual text on screen)\n2. 💡 Problem / Agitation (Common pain point customers face)\n3. ✨ The Transformation / Secret (How ${businessData.name} delivers results)\n4. 🚀 Direct Call-to-Action (e.g., 'DM \"BOOK\" or tap link in bio to book your slot')\n5. 🎵 Suggested Audio Vibe & B-Roll Visual Direction`,
    CAROUSEL_POST: `Create a high-retention 5-Slide Instagram Carousel Blueprint for ${businessData.name} (${businessData.industry} in India).\n\nStructure:\n- Slide 1: Bold Hook Headline & Curiosity Subtitle\n- Slide 2: The #1 Mistake People Make\n- Slide 3: Step 1 / Actionable Technique\n- Slide 4: Step 2 / Pro Transformation Tip\n- Slide 5: Recap & CTA (Save this post & book at docodo.in/book/${businessData.slug})\n\nInclude a full caption with emojis and 8 high-reach hashtags.`,
    WHATSAPP: `Create a personalized, high-converting WhatsApp promotional message for ${businessData.name} (${businessData.industry}). Keep it concise, friendly, include an irresistible limited-time offer, and add a direct booking link: docodo.in/book/${businessData.slug}. Max 150 words.`,
    WHATSAPP_BROADCAST: `Create a high-impact VIP WhatsApp Broadcast for existing and new clients of ${businessData.name} (${businessData.industry}). Announce a priority slot opening/exclusive perk with 1-click booking link docodo.in/book/${businessData.slug}. Professional, warm, and urgent.`,
    DM_AUTO_REPLY: `Write a 3-step high-converting Instagram DM & WhatsApp Auto-Response flow for ${businessData.name} (${businessData.industry}) when a prospect asks for prices, location, or appointment availability. Keep it friendly, empathetic, Indian conversational style, and guide them directly to book at docodo.in/book/${businessData.slug}.`,
    BLOG: `Write a helpful blog article outline (300 words) for ${businessData.name} about expert tips related to ${businessData.industry}. Include an SEO-friendly title, key insights, and a booking CTA.`,
    FAQ: `Generate 5 common customer FAQs with crisp answers for ${businessData.name}, a ${businessData.industry} business in India, addressing pricing, booking procedure, and location.`,
    REVIEW_REPLY: `Write a professional, warm response to a 5-star Google review for ${businessData.name}. Thank the customer, mention specific service quality, and invite them back.`,
  };

  const promptText = prompts[type] ?? prompts["INSTAGRAM"]!;

  const validTypes = [
    "DESCRIPTION",
    "SEO",
    "INSTAGRAM",
    "REEL_SCRIPT",
    "CAROUSEL_POST",
    "WHATSAPP_CAMPAIGN",
    "WHATSAPP_BROADCAST",
    "DM_AUTO_REPLY",
    "FAQ",
    "REVIEW_REPLY",
  ] as const;
  type AIContentType = (typeof validTypes)[number];
  const mappedType: AIContentType =
    type === "WHATSAPP" || type === "WHATSAPP_BROADCAST"
      ? "WHATSAPP_CAMPAIGN"
      : validTypes.includes(type as AIContentType)
      ? (type as AIContentType)
      : "INSTAGRAM";

  const res = await DocodoBackendAPI.generateContent({
    businessId: business.id,
    type: mappedType,
    prompt: promptText,
    industry: businessData.industry,
    name: businessData.name,
  });

  const finalContent = res.content || "AI generation completed via fallback engine.";

  await prisma.aIContent.create({
    data: { businessId: business.id, type, content: finalContent },
  });

  return finalContent;
}

export async function createStaffAction(data: {
  businessId?: string;
  name: string;
  role?: string;
  phone?: string;
  email?: string;
}) {
  const business = await requireBusinessOwnership(data?.businessId);

  if (!data?.name || !data.name.trim()) {
    throw new Error("Staff name is required.");
  }

  const staff = await prisma.staff.create({
    data: {
      businessId: business.id,
      name: data.name.trim(),
      role: data.role?.trim() || "Specialist",
      phone: data.phone?.trim() || null,
      email: data.email?.trim() || null,
      isActive: true,
    },
  });

  revalidatePath("/dashboard/settings");
  return staff;
}

export async function deleteStaffAction(staffId: string, businessId?: string) {
  const business = await requireBusinessOwnership(businessId);

  const staff = await prisma.staff.findUnique({
    where: { id: staffId },
    select: { id: true, businessId: true },
  });

  if (!staff) {
    throw new Error("Staff member not found.");
  }

  if (staff.businessId !== business.id) {
    throw new Error("Forbidden: you do not have permission to delete this staff member.");
  }

  await prisma.staff.delete({
    where: { id: staffId },
  });

  revalidatePath("/dashboard/settings");
  return { success: true };
}

const INDEX_TO_DAY_MAP: Record<number, string> = {
  0: "SUN", 1: "MON", 2: "TUE", 3: "WED", 4: "THU", 5: "FRI", 6: "SAT", 7: "SUN"
};

export async function updateWorkingHoursAction(
  workingHours: Array<{
    dayOfWeek?: number;
    day?: string;
    openTime: string;
    closeTime: string;
    isOpen: boolean;
    breakStart?: string | null;
    breakEnd?: string | null;
  }>,
  businessId?: string
) {
  const business = await requireBusinessOwnership(businessId);

  if (!Array.isArray(workingHours) || workingHours.length === 0) {
    throw new Error("Invalid working hours data: expected an array.");
  }

  const results = [];
  for (const item of workingHours) {
    let day = item.day ? item.day.toUpperCase() : undefined;
    if (!day && typeof item.dayOfWeek === "number") {
      day = INDEX_TO_DAY_MAP[item.dayOfWeek] || "MON";
    }

    if (!day) continue;

    const record = await prisma.workingHours.upsert({
      where: {
        businessId_day: {
          businessId: business.id,
          day,
        },
      },
      create: {
        businessId: business.id,
        day,
        openTime: item.openTime || "09:00",
        closeTime: item.closeTime || "19:00",
        isOpen: item.isOpen ?? true,
        ...(item.breakStart !== undefined ? { breakStart: item.breakStart } : {}),
        ...(item.breakEnd !== undefined ? { breakEnd: item.breakEnd } : {}),
      },
      update: {
        openTime: item.openTime || "09:00",
        closeTime: item.closeTime || "19:00",
        isOpen: item.isOpen ?? true,
        ...(item.breakStart !== undefined ? { breakStart: item.breakStart } : {}),
        ...(item.breakEnd !== undefined ? { breakEnd: item.breakEnd } : {}),
      },
    });
    results.push(record);
  }

  revalidatePath("/dashboard/settings");
  revalidatePath(`/book/${business.slug}`);
  return results;
}

