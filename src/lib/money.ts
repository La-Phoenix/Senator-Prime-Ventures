export const formatNaira = (kobo: number) => "₦" + (kobo / 100).toLocaleString("en-NG", { maximumFractionDigits: 2 });

/** "1,250,000" or "6500.50" to kobo; null if it is not a positive amount. */
export function nairaToKobo(input: string): number | null {
  const clean = input.replace(/[₦,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null;
  const kobo = Math.round(Number(clean) * 100);
  return kobo > 0 && Number.isSafeInteger(kobo) ? kobo : null;
}
export const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
/** A price of 0 means the owner has not set one: "ask us". */
export const priceLabel = (kobo: number, mode?: string) => (kobo ? formatNaira(kobo) + (mode === "stay" ? " / night" : "") : "Price on request");
