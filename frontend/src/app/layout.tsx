import type { Metadata, Viewport } from "next";
import { Unbounded, DM_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { safeJsonLdStringify } from "@/lib/json-ld";
import { defaultMetadata, jsonLd } from "@/lib/metadata";
import { ScrollProgress, PageTransition } from "@/components/layout/LayoutEffects";
import { LayoutProvider } from "@/components/layout/LayoutProvider";
import { AuthProvider } from "@/components/providers/SessionProvider";
import { OfflineDetector } from "@/components/ui/OfflineDetector";
import { DocodoQABot } from "@/components/ui/DocodoQABot";

const unbounded = Unbounded({
  subsets: ["latin"],
  weight: ["400", "700", "900"],
  variable: "--font-display",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-body",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

export const metadata: Metadata = defaultMetadata;

export const viewport: Viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(jsonLd) }}
        />
      </head>
      <body className={`${unbounded.variable} ${dmSans.variable} ${jetbrainsMono.variable} antialiased`}>
        <div className="ambient-bg" aria-hidden="true" />
        <OfflineDetector />
        <AuthProvider>
          <LayoutProvider>
            <ScrollProgress />
            <PageTransition>
              {children}
            </PageTransition>
          </LayoutProvider>
        </AuthProvider>
        <DocodoQABot />
      </body>
    </html>
  );
}
