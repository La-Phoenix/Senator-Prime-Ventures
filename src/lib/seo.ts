import type { Metadata } from "next";
import { sized } from "./media";
import { siteUrl } from "./whatsapp";

export const SITE_NAME = "Senator Prime Ventures";
export const absolute = (url: string) => new URL(url, siteUrl()).href;
export const clip = (s: string, n = 155) => { const t = s.replace(/\s+/g, " ").trim(); return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t; };

/** One place for a public page's title, description, canonical address and link preview. */
export function pageMeta({ title, description, path, image }: { title?: string; description: string; path: string; image?: string }): Metadata {
  const full = title ? `${title} | ${SITE_NAME}` : SITE_NAME;
  const picture = image ? absolute(sized(image, 1200)) : absolute("/og.png");
  return {
    title: title ?? { absolute: SITE_NAME }, description, alternates: { canonical: path },
    openGraph: { type: "website", siteName: SITE_NAME, locale: "en_NG", title: full, description, url: path, images: [picture] },
    twitter: { card: "summary_large_image", title: full, description, images: [picture] },
  };
}
