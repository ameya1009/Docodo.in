import { auth } from "@/lib/auth";
import { isFounderAuthenticated } from "@/lib/founder-auth";

export function isUnauthorizedError(error: unknown): boolean {
  return error instanceof Error && error.message.startsWith("Unauthorized");
}

/**
 * Verifies that the current caller is either a verified Founder
 * or an authenticated ADMIN user. Throws an Error if unauthorized.
 */
export async function requireFounderOrAdmin(): Promise<void> {
  const [session, isFounder] = await Promise.all([
    auth().catch(() => null),
    isFounderAuthenticated().catch(() => false),
  ]);
  const isAdmin = (session?.user as { role?: string } | undefined)?.role === "ADMIN";
  if (!isFounder && !isAdmin) {
    throw new Error("Unauthorized: founder or admin authentication required.");
  }
}
