import type { MetadataRoute } from "next";
import { publicProducts, visibleCategories } from "@/lib/store";
import { siteUrl } from "@/lib/whatsapp";

// Built on request, so new products appear without a redeploy.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [categories, products] = await Promise.all([visibleCategories(), publicProducts({ limit: 5000 })]);
  const url = siteUrl();
  return [
    { url: `${url}/` }, { url: `${url}/shop` }, { url: `${url}/track` },
    ...categories.map((c) => ({ url: `${url}/c/${c.slug}` })),
    ...products.map((p) => ({ url: `${url}/p/${p.slug}`, lastModified: p.updatedAt })),
  ];
}
