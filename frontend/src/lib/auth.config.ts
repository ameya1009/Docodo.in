import type { NextAuthConfig } from "next-auth";
import { NextResponse } from "next/server";
import { safeCallbackPath } from "./safe-redirect";

const authSecret =
  process.env.AUTH_SECRET ||
  process.env.NEXTAUTH_SECRET ||
  (process.env.NODE_ENV !== "production" ? "docodo-dev-auth-secret-key-32-chars-minimum" : undefined);

export const authConfig: NextAuthConfig = {
  trustHost: true,
  secret: authSecret,
  session: { strategy: "jwt" },
  pages: {
    signIn: "/auth/login",
    error: "/auth/error",
  },
  providers: [], // Configured in auth.ts with DB adapters and credentials
  callbacks: {
    authorized({ auth, request: { nextUrl, url } }) {
      const isLoggedIn = !!auth?.user;
      const { pathname } = nextUrl;

      // Resolve canonical origin: enforce https://docodo.in if origin is localhost, 127.0.0.1, or missing
      const rawOrigin = (nextUrl.origin && !nextUrl.origin.includes("localhost") && !nextUrl.origin.includes("127.0.0.1"))
        ? nextUrl.origin
        : (process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_APP_URL || "https://docodo.in");
      const canonicalOrigin = (!rawOrigin || rawOrigin.includes("localhost") || rawOrigin.includes("127.0.0.1"))
        ? "https://docodo.in"
        : rawOrigin;

      // Protect dashboard and onboarding routes (except public activation if any)
      const isProtectedRoute =
        pathname.startsWith("/dashboard") ||
        (pathname.startsWith("/onboarding") && !pathname.startsWith("/onboarding/activate"));

      if (isProtectedRoute) {
        if (!isLoggedIn) {
          const redirectUrl = new URL("/auth/login", canonicalOrigin);
          redirectUrl.searchParams.set("callbackUrl", pathname);
          return NextResponse.redirect(redirectUrl);
        }
        // Enforce canonical production domain when accessing protected routes from localhost
        if (nextUrl.hostname === "localhost" || nextUrl.hostname === "127.0.0.1") {
          return NextResponse.redirect(new URL(pathname + nextUrl.search, "https://docodo.in"));
        }
        return true;
      }

      // Redirect logged-in users away from login/signup auth pages
      if ((pathname === "/auth/login" || pathname === "/auth/signup") && isLoggedIn) {
        return NextResponse.redirect(new URL("/dashboard", canonicalOrigin));
      }

      return true;
    },
    async redirect({ url, baseUrl }) {
      const canonicalBase = "https://docodo.in";
      if (url.startsWith("/")) {
        return `${canonicalBase}${safeCallbackPath(url, "/dashboard")}`;
      }
      try {
        const parsed = new URL(url);
        if (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1") {
          return `${canonicalBase}${safeCallbackPath(`${parsed.pathname}${parsed.search}${parsed.hash}`, "/dashboard")}`;
        }
        if (parsed.hostname === "docodo.in" || parsed.hostname.endsWith(".docodo.in")) {
          return url;
        }
      } catch {
        // Fallback to canonical dashboard
      }
      return `${canonicalBase}/dashboard`;
    },
  },
};
