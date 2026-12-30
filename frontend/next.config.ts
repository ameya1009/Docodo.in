import type { NextConfig } from "next";

const allowedOrigins = [
  "docodo.in",
  "www.docodo.in",
  "*.docodo.in",
  ...(process.env.VERCEL_URL ? [process.env.VERCEL_URL] : []),
];

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      allowedOrigins,
    },
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**.googleusercontent.com" },
      { protocol: "https", hostname: "**.supabase.co" },
    ],
  },
  async redirects() {
    return [
      {
        source: "/login",
        destination: "/auth/login",
        permanent: true,
      },
      {
        source: "/signup",
        destination: "/auth/signup",
        permanent: true,
      },
      {
        source: "/register",
        destination: "/auth/signup",
        permanent: true,
      },
      {
        source: "/refund",
        destination: "/refund-policy",
        permanent: true,
      },
      {
        source: "/pricing-plans",
        destination: "/pricing",
        permanent: true,
      },
    ];
  },
  async headers() {
    const scriptSrc =
      process.env.NODE_ENV !== "production"
        ? "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://checkout.razorpay.com https://*.razorpay.com"
        : "script-src 'self' 'unsafe-inline' https://checkout.razorpay.com https://*.razorpay.com";

    const baseCsp = [
      "default-src 'self'",
      scriptSrc,
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' data: https://fonts.gstatic.com",
      "img-src 'self' data: blob: https://*.googleusercontent.com https://*.supabase.co https://*.razorpay.com",
      "connect-src 'self' https://www.docodo.in https://docodo.in https://*.supabase.co https://api.razorpay.com https://*.razorpay.com https://lumberjack.razorpay.com",
      "frame-src 'self' https://api.razorpay.com https://checkout.razorpay.com https://*.razorpay.com",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self' https://api.razorpay.com",
    ].join("; ");

    return [
      {
        // Public clinic booking routes: permit embedding in iframes on doctors' own websites
        source: "/book/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-XSS-Protection", value: "1; mode=block" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains; preload" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=(), payment=(self \"https://checkout.razorpay.com\")" },
          { key: "Content-Security-Policy", value: `${baseCsp}; frame-ancestors *` },
        ],
      },
      {
        // All non-booking routes: strict clickjacking protection
        source: "/((?!book(?:/|$)).*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-XSS-Protection", value: "1; mode=block" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains; preload" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=(), payment=(self \"https://checkout.razorpay.com\")" },
          { key: "Content-Security-Policy", value: `${baseCsp}; frame-ancestors 'none'` },
        ],
      },
      {
        // Dashboard & admin routes: absolute tenant framing prohibition
        source: "/dashboard/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: `${baseCsp}; frame-ancestors 'none'` },
        ],
      },
      {
        // Authentication & credentials routes: absolute framing prohibition
        source: "/auth/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: `${baseCsp}; frame-ancestors 'none'` },
        ],
      },
    ];
  },
};

export default nextConfig;
