/** Normalise a Nigerian number to 234XXXXXXXXXX, or null if it is not valid. */
export function normalizePhone(input: string): string | null {
  const d = input.replace(/[\s\-()]/g, "").replace(/^\+/, "");
  if (/^234\d{10}$/.test(d)) return d;
  return /^0\d{10}$/.test(d) ? "234" + d.slice(1) : null;
}
export const formatPhone = (n: string) => (n.startsWith("234") ? "0" + n.slice(3) : n);
