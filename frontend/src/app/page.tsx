import type { Metadata } from "next";
import { SITE_CONFIG } from "@/lib/metadata";
import { HomePageClient } from "./HomePageClient";

const HOME_TITLE = "Docodo | Clinic Booking & WhatsApp CRM for Doctors";

export const metadata: Metadata = {
  title: {
    absolute: HOME_TITLE,
  },
  description: SITE_CONFIG.description,
  alternates: {
    canonical: "https://www.docodo.in/",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "https://www.docodo.in/",
    title: HOME_TITLE,
    description: SITE_CONFIG.description,
    siteName: SITE_CONFIG.name,
    images: [
      {
        url: SITE_CONFIG.ogImage,
        width: 1200,
        height: 630,
        alt: HOME_TITLE,
      },
    ],
  },
};

export default function Home() {
  return <HomePageClient />;
}
