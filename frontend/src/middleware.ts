import NextAuth from "next-auth";
import { NextResponse, type NextRequest } from "next/server";
import { authConfig } from "@/lib/auth.config";

const { auth } = NextAuth(authConfig);
const authMiddleware = auth(() => NextResponse.next());

export function buildCspReportOnlyHeader(nonce: string, pathname: string): string {
  const isBookRoute = pathname === "/book" || pathname.startsWith("/book/");

  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://checkout.razorpay.com https://*.razorpay.com`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    "img-src 'self' data: blob: https://*.googleusercontent.com https://*.supabase.co https://*.razorpay.com",
    "connect-src 'self' https://www.docodo.in https://docodo.in https://*.supabase.co https://api.razorpay.com https://*.razorpay.com https://lumberjack.razorpay.com",
    "frame-src 'self' https://api.razorpay.com https://checkout.razorpay.com https://*.razorpay.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self' https://api.razorpay.com",
    `frame-ancestors ${isBookRoute ? "*" : "'none'"}`,
  ].join("; ");
}

export default async function middleware(request: NextRequest, event?: unknown) {
  const { pathname } = request.nextUrl;
  const nonce = btoa(crypto.randomUUID());
  const cspReportOnly = buildCspReportOnlyHeader(nonce, pathname);

  const normalizedPath = pathname.toLowerCase();
  const isDashboardOrOnboarding =
    normalizedPath.startsWith("/dashboard") ||
    (normalizedPath.startsWith("/onboarding") && !normalizedPath.startsWith("/onboarding/activate"));
  const isAuthProtectedScope =
    isDashboardOrOnboarding ||
    normalizedPath.startsWith("/auth");

  let authSetCookies: string[] = [];

  if (isAuthProtectedScope) {
    let authRes: Response | undefined;
    try {
      authRes = await (
        authMiddleware as (req: NextRequest, ctx?: unknown) => Promise<Response | undefined>
      )(request, event ?? {});
    } catch (err) {
      console.error("[Middleware] Auth check failed, failing closed:", err);
      if (isDashboardOrOnboarding) {
        const rawOrigin =
          request.nextUrl.origin &&
          !request.nextUrl.origin.includes("localhost") &&
          !request.nextUrl.origin.includes("127.0.0.1")
            ? request.nextUrl.origin
            : process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_APP_URL || "https://docodo.in";
        const canonicalOrigin =
          !rawOrigin || rawOrigin.includes("localhost") || rawOrigin.includes("127.0.0.1")
            ? "https://docodo.in"
            : rawOrigin;
        const loginUrl = new URL("/auth/login", canonicalOrigin);
        loginUrl.searchParams.set("callbackUrl", pathname);
        const failClosedRes = NextResponse.redirect(loginUrl);
        failClosedRes.headers.set("Content-Security-Policy-Report-Only", cspReportOnly);
        failClosedRes.headers.set("x-nonce", nonce);
        return failClosedRes;
      }
      authRes = undefined;
    }

    if (authRes) {
      if (authRes.headers.get("location") || authRes.status >= 300) {
        authRes.headers.set("Content-Security-Policy-Report-Only", cspReportOnly);
        authRes.headers.set("x-nonce", nonce);
        return authRes;
      }
      const getSetCookie = (authRes.headers as unknown as { getSetCookie?: () => string[] }).getSetCookie;
      if (typeof getSetCookie === "function") {
        authSetCookies = getSetCookie.call(authRes.headers);
      } else {
        const singleCookie = authRes.headers.get("set-cookie");
        if (singleCookie) authSetCookies = [singleCookie];
      }
    }
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  for (const cookie of authSetCookies) {
    response.headers.append("set-cookie", cookie);
  }

  response.headers.set("Content-Security-Policy-Report-Only", cspReportOnly);
  response.headers.set("x-nonce", nonce);

  return response;
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml|js)$).*)",
  ],
};
