import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/whatsapp";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/order/", "/checkout", "/pay/", "/stays/"] }, sitemap: `${siteUrl()}/sitemap.xml` };
}
