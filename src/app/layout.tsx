import type { Metadata } from "next";
import { Cormorant_Garamond, Jost } from "next/font/google";
import { SITE_NAME } from "@/lib/seo";
import { siteUrl } from "@/lib/whatsapp";
import "./globals.css";

const display = Cormorant_Garamond({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-display" });
const body = Jost({ subsets: ["latin"], variable: "--font-body" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
  description: "Senator Prime Ventures: home appliances, furniture, stationery, vehicles and shortlet stays in Nigeria.",
  applicationName: SITE_NAME,
  icons: { icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }], apple: "/icons/apple-180.png" },
  // Set after adding the site in Google Search Console.
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION },
};

// Runs before paint so a saved theme never flashes. Light is the default.
const themeScript = `try{var t=localStorage.getItem("spv-theme");if(t==="dark"||t==="system")document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="light" className={`${display.variable} ${body.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body>{children}</body>
    </html>
  );
}
