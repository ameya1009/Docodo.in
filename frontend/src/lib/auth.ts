import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { db } from "@/lib/supabase-db";
import { z } from "zod";
import { authConfig } from "./auth.config";
import { checkRateLimitAsync } from "@/lib/rate-limit";

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

if (!process.env.NEXTAUTH_URL || process.env.NEXTAUTH_URL.includes("localhost")) {
  process.env.NEXTAUTH_URL = "https://docodo.in";
}
if (!process.env.AUTH_URL || process.env.AUTH_URL.includes("localhost")) {
  process.env.AUTH_URL = "https://docodo.in";
}

function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  if (!secret) {
    if (process.env.NEXT_PHASE === "phase-production-build") {
      return "docodo-build-phase-placeholder-secret-32-chars";
    }
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "[auth] Critical: AUTH_SECRET or NEXTAUTH_SECRET must be set in production environments."
      );
    }
    return "docodo-dev-auth-secret-ephemeral-key-32-chars-min";
  }
  return secret;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  session: { strategy: "jwt" },
  trustHost: true,
  secret: getAuthSecret(),
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, request) {
        const parsed = credentialsSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const { email, password } = parsed.data;
        const normalizedEmail = email.trim().toLowerCase();

        const ip =
          request?.headers?.get("x-forwarded-for")?.split(",")[0]?.trim() ||
          request?.headers?.get("x-real-ip") ||
          "unknown";

        const rlEmail = await checkRateLimitAsync(`nextauth_login:${normalizedEmail}`, {
          maxTokens: 10,
          intervalMs: 15 * 60 * 1000,
        });
        if (!rlEmail.allowed) return null;

        if (ip !== "unknown") {
          const rlIp = await checkRateLimitAsync(`nextauth_login_ip:${ip}`, {
            maxTokens: 30,
            intervalMs: 15 * 60 * 1000,
          });
          if (!rlIp.allowed) return null;
        }

        let user: any = null;
        try {
          const { prisma } = await import("@/lib/prisma");
          user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
        } catch {
          user = null;
        }

        if (!user) {
          try {
            user = await db.user.findUnique({ where: { email: normalizedEmail } });
          } catch {
            user = null;
          }
        }

        if (!user || !user.password) return null;

        const bcrypt = await import("bcryptjs");
        const valid = await bcrypt.compare(password, user.password);
        if (!valid) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
          role: user.role || "OWNER",
          plan: user.plan || "PILOT",
          emailVerified: user.emailVerified ? new Date(user.emailVerified).toISOString() : null,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user?.id) {
        token.id = user.id;
        token.role = (user as any).role || "OWNER";
        token.plan = (user as any).plan || "PILOT";
        token.emailVerified = (user as any).emailVerified
          ? new Date((user as any).emailVerified).toISOString()
          : null;
      }

      if (trigger === "update" && session?.businessId) {
        token.businessId = session.businessId;
        token.businessSlug = session.businessSlug;
        token.onboardingComplete = session.onboardingComplete ?? true;
        if (session.plan) token.plan = session.plan;
      }

      // If businessId, plan, or emailVerified is not yet resolved on the token, dynamically resolve it from the database
      const userId = (token.id as string) || (user?.id as string);
      if (userId && (!token.businessId || !token.plan || token.emailVerified === undefined)) {
        try {
          const { prisma } = await import("@/lib/prisma");
          const [business, userDb] = await Promise.all([
            prisma.business.findFirst({ where: { ownerId: userId } }),
            prisma.user.findUnique({ where: { id: userId }, select: { plan: true, role: true, emailVerified: true } }),
          ]);
          if (business) {
            token.businessId = business.id;
            token.businessSlug = business.slug;
            token.onboardingComplete = business.onboardingComplete;
          }
          if (userDb?.plan) {
            token.plan = userDb.plan;
          }
          if (userDb?.role) {
            token.role = userDb.role;
          }
          if (userDb !== null && userDb !== undefined) {
            token.emailVerified = userDb.emailVerified
              ? new Date(userDb.emailVerified).toISOString()
              : null;
          }
        } catch {
          try {
            const [business, userDb] = await Promise.all([
              db.business.findFirst({ where: { ownerId: userId } }),
              db.user.findUnique({ where: { id: userId } }),
            ]);
            if (business) {
              token.businessId = business.id;
              token.businessSlug = business.slug;
              token.onboardingComplete = business.onboardingComplete;
            }
            if (userDb?.plan) {
              token.plan = userDb.plan;
            }
            if (userDb?.role) {
              token.role = userDb.role;
            }
            if (userDb !== null && userDb !== undefined) {
              token.emailVerified = userDb.emailVerified
                ? new Date(userDb.emailVerified).toISOString()
                : null;
            }
          } catch (err) {
            console.warn("[Auth JWT Callback] Failed resolving business for user:", err);
          }
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        if (typeof token.id === "string") session.user.id = token.id;
        if (typeof token.businessId === "string") session.user.businessId = token.businessId;
        if (typeof token.businessSlug === "string") session.user.businessSlug = token.businessSlug;
        if (typeof token.onboardingComplete === "boolean") session.user.onboardingComplete = token.onboardingComplete;
        if (typeof token.plan === "string") session.user.plan = token.plan;
        if (typeof token.role === "string") session.user.role = token.role;
        if (typeof token.emailVerified === "string") {
          session.user.emailVerified = new Date(token.emailVerified);
        } else if (token.emailVerified === null) {
          session.user.emailVerified = null;
        }
      }
      return session;
    },
  },
});

