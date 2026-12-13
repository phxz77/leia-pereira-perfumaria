import type { MetadataRoute } from "next";
import { getActiveCategories, getAllProductSlugs } from "@/lib/services/catalog";
import { siteUrl } from "@/lib/env";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, categories] = await Promise.all([getAllProductSlugs(), getActiveCategories()]);
  return [
    { url: `${siteUrl}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${siteUrl}/perfumes`, changeFrequency: "daily", priority: 0.9 },
    ...categories.map((c) => ({ url: `${siteUrl}/perfumes?categoria=${c.slug}`, changeFrequency: "weekly" as const, priority: 0.7 })),
    ...products.map((p) => ({ url: `${siteUrl}/perfumes/${p.slug}`, lastModified: p.updated_at, changeFrequency: "weekly" as const, priority: 0.8 })),
    { url: `${siteUrl}/sobre`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${siteUrl}/politica-de-privacidade`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${siteUrl}/trocas-e-devolucoes`, changeFrequency: "yearly", priority: 0.2 },
  ];
}
