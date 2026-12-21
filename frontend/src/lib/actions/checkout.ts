"use server";

import crypto from "crypto";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { razorpay } from "@/lib/razorpay";
import { revalidatePath } from "next/cache";

export async function createCheckoutOrder(bookingId: string) {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("Unauthorized");
  }

  // RBI PA & Direct Settlement Compliance: central Razorpay orders are strictly
  // restricted to Docodo SaaS subscriptions (/api/create-order), never bookingId.
  if (bookingId) {
    throw new Error(
      "RBI_PA_DIRECT_SETTLEMENT_MANDATE: Platform Razorpay account cannot collect customer appointment payments directly. Merchant appointments must be settled directly with the business via Pay at Venue or Merchant UPI."
    );
  }

  const keyId =
    process.env.RAZORPAY_KEY_ID ||
    process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ||
    (process.env.NODE_ENV !== "production" ? "rzp_test_dummy" : "");

  if (!keyId) {
    throw new Error("RAZORPAY_KEY_ID environment variable is not configured.");
  }

  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { business: true },
  });

  if (!booking) {
    throw new Error("Booking not found");
  }

  if (booking.price <= 0) {
    throw new Error("Cannot create a checkout order for a free service");
  }

  // Razorpay expects amount in paise (1 INR = 100 paise)
  const amountInPaise = Math.round(booking.price * 100);

  const options = {
    amount: amountInPaise,
    currency: "INR",
    receipt: `receipt_${booking.id.slice(0, 30)}`,
    notes: {
      businessId: booking.businessId,
      bookingId: booking.id,
    },
  };

  const order = await razorpay.orders.create(options);

  await prisma.booking.update({
    where: { id: booking.id },
    data: { razorpayOrderId: order.id },
  });

  return {
    keyId,
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    businessName: booking.business.name,
    customerName: booking.customerName,
    customerEmail: booking.customerEmail ?? undefined,
    customerPhone: booking.customerPhone,
  };
}

export async function verifyPayment(
  bookingId: string,
  razorpayPaymentId: string,
  razorpayOrderId: string,
  razorpaySignature: string
) {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("Unauthorized");
  }

  const secret = process.env.RAZORPAY_KEY_SECRET || (process.env.NODE_ENV !== "production" ? "docodo_sandbox_secret" : "");
  if (!secret) {
    throw new Error("RAZORPAY_KEY_SECRET environment variable is not configured.");
  }

  const generatedSignature = crypto
    .createHmac("sha256", secret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest("hex");

  const genBuf = Buffer.from(generatedSignature, "utf-8");
  const sigBuf = Buffer.from(razorpaySignature, "utf-8");

  if (genBuf.length !== sigBuf.length || !crypto.timingSafeEqual(genBuf, sigBuf)) {
    throw new Error("Payment verification failed: invalid signature.");
  }

  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    select: {
      id: true,
      price: true,
      razorpayOrderId: true,
      business: { select: { ownerId: true } },
    },
  });

  if (!booking) {
    throw new Error("Booking not found");
  }

  if (booking.business.ownerId !== session.user.id) {
    throw new Error("Forbidden");
  }

  if (booking.razorpayOrderId && booking.razorpayOrderId !== razorpayOrderId) {
    throw new Error("Payment verification failed: order mismatch.");
  }

  const updatedBooking = await prisma.booking.update({
    where: { id: bookingId },
    data: {
      status: "CONFIRMED",
      paymentStatus: "PAID",
      razorpayPaymentId,
      paidAmount: booking.price,
    },
    include: { business: true, service: true },
  });

  if (updatedBooking.customerEmail) {
    import("@/lib/notifications").then(({ sendBookingConfirmationEmail }) => {
      sendBookingConfirmationEmail({
        toEmail: updatedBooking.customerEmail!,
        customerName: updatedBooking.customerName,
        businessName: updatedBooking.business.name,
        serviceName: updatedBooking.service?.name || "Appointment",
        date: updatedBooking.date,
        startTime: updatedBooking.startTime,
        price: updatedBooking.price,
        paymentMethod: updatedBooking.paymentMethod || "Online / UPI",
      }).catch((err) => console.warn("[Email Notification] Failed:", err));
    });
  }

  revalidatePath(`/book/${updatedBooking.business.slug}`);
  revalidatePath("/dashboard/bookings");
  revalidatePath("/dashboard");

  return { success: true, bookingId: updatedBooking.id };
}
