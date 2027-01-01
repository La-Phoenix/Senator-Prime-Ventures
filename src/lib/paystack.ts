/**
 * Everything Paystack-specific. With no PAYSTACK_SECRET_KEY the app uses a demo payment page (never in production).
 * Request shapes follow Paystack's published specification (github.com/PaystackOSS/openapi).
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { markPaid, releaseOrder, staleOrders, type Order } from "./orders";

const API = "https://api.paystack.co";
export const isMock = () => !process.env.PAYSTACK_SECRET_KEY;
export const mockAllowed = () => isMock() && (process.env.NODE_ENV !== "production" || !!process.env.ALLOW_MOCK_PAY);
const headers = () => ({ Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`, "Content-Type": "application/json" });

export async function startPayment(order: Order, callbackUrl: string): Promise<string> {
  if (isMock()) {
    if (!mockAllowed()) throw new Error("Payments are not set up.");
    return `/pay/mock?reference=${encodeURIComponent(order.reference)}&k=${order.accessToken}`;
  }
  const res = await fetch(`${API}/transaction/initialize`, {
    method: "POST", headers: headers(), signal: AbortSignal.timeout(15_000),
    body: JSON.stringify({ email: order.email, amount: order.totalKobo, currency: "NGN", reference: order.reference, callback_url: callbackUrl, metadata: { order_id: order.id } }),
  });
  const json = (await res.json().catch(() => null)) as { status?: boolean; message?: string; data?: { authorization_url?: string } } | null;
  if (!res.ok || !json?.status || !json.data?.authorization_url) throw new Error(`Paystack refused to start the payment: ${json?.message ?? res.status}`);
  return json.data.authorization_url;
}

export type Verified = { status: string; amountKobo: number; currency: string };
export async function verifyPayment(reference: string): Promise<Verified> {
  const res = await fetch(`${API}/transaction/verify/${encodeURIComponent(reference)}`, { headers: headers(), signal: AbortSignal.timeout(15_000), cache: "no-store" });
  // An unknown reference means nothing was paid; any other failure is "we could not find out".
  if (!res.ok && res.status !== 404 && res.status !== 400) throw new Error(`Paystack verify failed: ${res.status}`);
  const json = (await res.json().catch(() => null)) as { status?: boolean; data?: { status?: string; amount?: number; currency?: string } } | null;
  return { status: (json?.status && json.data?.status) || "not_found", amountKobo: json?.data?.amount ?? 0, currency: json?.data?.currency ?? "" };
}

/** The only way an order becomes paid: we ask Paystack ourselves. */
export async function confirmPayment(reference: string, verify = verifyPayment) {
  const v = await verify(reference);
  return v.status === "success" ? markPaid(reference, v.amountKobo, v.currency) : { ok: false };
}

/** Release expired holds, but first check Paystack so a payment whose notice got lost is not cancelled. */
export async function reconcileStale() {
  for (const order of await staleOrders()) {
    try {
      if (!isMock() && (await confirmPayment(order.reference)).ok) continue;
      await releaseOrder(order.id);
    } catch (e) { console.error("[reconcile]", order.reference, (e as Error).message); }
  }
}

const same = (expected: string, given: string) => { const a = Buffer.from(expected), b = Buffer.from(given.toLowerCase()); return a.length === b.length && timingSafeEqual(a, b); };

/**
 * `x-paystack-signature`: hex HMAC-SHA512 of the raw body with the secret key.
 * `Paystack-Signature` (newer, `t=<unix>,v1=<key id>:<hex>` over "t.body" with the whsec_ secret): built from a
 * third-party description; confirm against a real delivery. A webhook never marks an order paid by itself.
 */
export function validSignature(raw: string, legacy: string | null, signed: string | null): boolean {
  const key = process.env.PAYSTACK_SECRET_KEY, whsec = process.env.PAYSTACK_WEBHOOK_SECRET;
  if (key && legacy && same(createHmac("sha512", key).update(raw).digest("hex"), legacy)) return true;
  if (!whsec || !signed) return false;
  const t = /(?:^|,)t=(\d+)/.exec(signed)?.[1];
  if (!t) return false;
  return [...signed.matchAll(/v1=(?:[^,:]*:)?([a-f0-9]+)/gi)].some(([, hex]) => same(createHmac(hex.length === 64 ? "sha256" : "sha512", whsec).update(`${t}.${raw}`).digest("hex"), hex));
}
