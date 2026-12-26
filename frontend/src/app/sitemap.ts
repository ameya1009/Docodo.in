import { MetadataRoute } from "next";
import { SITE_CONFIG } from "@/lib/metadata";
import { VERTICALS } from "@/lib/constants";
import { prisma } from "@/lib/prisma";

function toUrlSegment(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const DEFAULT_STATE_CITIES = [
  { state: "maharashtra", city: "pune" },
  { state: "maharashtra", city: "mumbai" },
  { state: "maharashtra", city: "nagpur" },
  { state: "maharashtra", city: "nashik" },
  { state: "karnataka", city: "bengaluru" },
  { state: "karnataka", city: "mysuru" },
  { state: "delhi", city: "new-delhi" },
  { state: "tamil-nadu", city: "chennai" },
  { state: "tamil-nadu", city: "coimbatore" },
  { state: "telangana", city: "hyderabad" },
  { state: "gujarat", city: "ahmedabad" },
  { state: "gujarat", city: "surat" },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseRoutes: Array<{ path: string; priority: number; changeFrequency: "daily" | "weekly" | "monthly" }> = [
    { path: "", priority: 1.0, changeFrequency: "daily" },
    { path: "/features", priority: 0.9, changeFrequency: "weekly" },
    { path: "/how-it-works", priority: 0.9, changeFrequency: "weekly" },
    { path: "/pricing", priority: 0.9, changeFrequency: "weekly" },
    { path: "/solutions", priority: 0.9, changeFrequency: "weekly" },
    { path: "/demo", priority: 0.9, changeFrequency: "weekly" },
    { path: "/care-plans", priority: 0.9, changeFrequency: "weekly" },
    { path: "/tools", priority: 0.9, changeFrequency: "weekly" },
    { path: "/tools/roi-calculator", priority: 0.9, changeFrequency: "weekly" },
    { path: "/tools/qr-standee", priority: 0.85, changeFrequency: "weekly" },
    { path: "/tools/whatsapp-nurturer", priority: 0.8, changeFrequency: "weekly" },
    { path: "/tools/content-repurposer", priority: 0.8, changeFrequency: "weekly" },
    { path: "/clinics", priority: 0.9, changeFrequency: "weekly" },
    { path: "/audit", priority: 0.8, changeFrequency: "weekly" },
    { path: "/about", priority: 0.7, changeFrequency: "monthly" },
    { path: "/faq", priority: 0.7, changeFrequency: "monthly" },
    { path: "/case-studies", priority: 0.8, changeFrequency: "monthly" },
    { path: "/contact", priority: 0.8, changeFrequency: "monthly" },
    { path: "/privacy", priority: 0.6, changeFrequency: "monthly" },
    { path: "/terms", priority: 0.6, changeFrequency: "monthly" },
    { path: "/refund-policy", priority: 0.6, changeFrequency: "monthly" },
    { path: "/onboarding", priority: 0.95, changeFrequency: "weekly" },
    { path: "/automations", priority: 0.85, changeFrequency: "weekly" },
    { path: "/integrations", priority: 0.85, changeFrequency: "weekly" },
    { path: "/checkout", priority: 0.8, changeFrequency: "weekly" },
  ];

  const verticalRoutes = VERTICALS.map((v) => ({
    path: `/for/${v.slug}`,
    priority: 0.85,
    changeFrequency: "weekly" as const,
  }));

  let publishedBusinesses: Array<{ slug: string; city: string | null; state: string | null; updatedAt?: Date }> = [];
  try {
    publishedBusinesses = await prisma.business.findMany({
      where: { isPublished: true },
      select: { slug: true, city: true, state: true, updatedAt: true },
      take: 1000,
    });
  } catch {
    publishedBusinesses = [];
  }

  const businessRoutes: MetadataRoute.Sitemap = publishedBusinesses.map((biz) => ({
    url: `${SITE_CONFIG.url}/book/${biz.slug}`,
    lastModified: biz.updatedAt ? new Date(biz.updatedAt) : new Date(),
    changeFrequency: "daily",
    priority: 0.85,
  }));

  const cityPairs = new Map<string, { state: string; city: string }>();
  for (const item of DEFAULT_STATE_CITIES) {
    cityPairs.set(`${item.state}/${item.city}`, item);
  }
  for (const biz of publishedBusinesses) {
    if (biz.city) {
      const stateSeg = toUrlSegment(biz.state || "maharashtra");
      const citySeg = toUrlSegment(biz.city);
      if (stateSeg && citySeg) {
        cityPairs.set(`${stateSeg}/${citySeg}`, { state: stateSeg, city: citySeg });
      }
    }
  }

  const clinicCityRoutes: MetadataRoute.Sitemap = Array.from(cityPairs.values()).map(({ state, city }) => ({
    url: `${SITE_CONFIG.url}/clinics/${state}/${city}`,
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  const staticEntries: MetadataRoute.Sitemap = [...baseRoutes, ...verticalRoutes].map((route) => ({
    url: `${SITE_CONFIG.url}${route.path}`,
    lastModified: new Date(),
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));

  return [...staticEntries, ...clinicCityRoutes, ...businessRoutes];
}

