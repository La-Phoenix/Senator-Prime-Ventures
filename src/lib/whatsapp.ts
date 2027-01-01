import { WHATSAPP_NUMBER } from "./constants";
export const whatsappLink = (message: string) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
export const HELLO = "Hello Senator Prime Ventures, I have a question.";
// Without an explicit address, a Vercel deployment uses its production domain rather than localhost.
const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL || (vercelHost ? `https://${vercelHost}` : "http://localhost:3000")).replace(/\/$/, "");
