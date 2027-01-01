"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { bagProducts, createOrder, listZones, orderByReference, OrderError, releaseOrder, trackOrder } from "@/lib/orders";
import { orderNo, type Status } from "@/lib/orderState";
import { confirmPayment, mockAllowed, startPayment } from "@/lib/paystack";
import { clientIp, rateLimit } from "@/lib/rateLimit";
import { createBooking, createRequest, isRequest } from "@/lib/stays";
import { siteUrl } from "@/lib/whatsapp";

export async function quoteBag(ids: number[]) {
  const clean = ids.filter((n) => Number.isInteger(n) && n > 0).slice(0, 50);
  const [items, zones] = await Promise.all([bagProducts(clean), listZones(true)]);
  return { items, zones: zones.map((z) => ({ id: z.id, name: z.name, feeKobo: z.feeKobo })) };
}

export async function checkout(input: unknown): Promise<{ error: string } | { url: string }> {
  if (!rateLimit("checkout:" + clientIp(await headers()), 10, 60_000)) return { error: "Too many attempts. Wait a minute and try again." };
  try {
    const order = await createOrder(input);
    try {
      return { url: await startPayment(order, `${siteUrl()}/order/${orderNo(order.id)}?k=${order.accessToken}`) };
    } catch (e) {
      await releaseOrder(order.id);
      console.error("[checkout]", (e as Error).message);
      return { error: "We could not start the payment. Please try again in a moment." };
    }
  } catch (e) {
    if (e instanceof OrderError) return { error: e.message };
    console.error("[checkout]", e);
    return { error: "Something went wrong. Please try again." };
  }
}

export type Tracked = { error?: string; no?: string; status?: Status; paid?: boolean; pickup?: boolean; stay?: boolean; request?: boolean; receipt?: string };
export async function track(_: Tracked, form: FormData): Promise<Tracked> {
  if (!rateLimit("track:" + clientIp(await headers()), 15, 10 * 60_000)) return { error: "Too many tries. Wait a few minutes." };
  const order = await trackOrder(String(form.get("no") ?? ""), String(form.get("phone") ?? ""));
  if (!order) return { error: "We could not find an order with that number and phone. Check both and try again." };
  return { no: orderNo(order.id), status: order.status, paid: order.payment === "paid", pickup: order.method === "pickup", stay: !!order.stayFrom, request: isRequest(order),
    // Number and phone both matched, so the customer may open their receipt again.
    receipt: order.payment === "paid" ? `/order/${orderNo(order.id)}?k=${order.accessToken}` : undefined };
}

export async function bookStay(input: unknown): Promise<{ error: string } | { url: string }> {
  if (!rateLimit("checkout:" + clientIp(await headers()), 10, 60_000)) return { error: "Too many attempts. Wait a minute and try again." };
  try {
    const order = await createBooking(input);
    try {
      return { url: await startPayment(order, `${siteUrl()}/order/${orderNo(order.id)}?k=${order.accessToken}`) };
    } catch (e) {
      await releaseOrder(order.id);
      console.error("[booking]", (e as Error).message);
      return { error: "We could not start the payment. Please try again in a moment." };
    }
  } catch (e) {
    if (e instanceof OrderError) return { error: e.message };
    console.error("[booking]", e);
    return { error: "Something went wrong. Please try again." };
  }
}

export async function requestStay(input: unknown): Promise<{ error: string } | { url: string }> {
  if (!rateLimit("request:" + clientIp(await headers()), 5, 60_000)) return { error: "Too many attempts. Wait a minute and try again." };
  try {
    const order = await createRequest(input);
    return { url: `/order/${orderNo(order.id)}?k=${order.accessToken}` };
  } catch (e) {
    if (e instanceof OrderError) return { error: e.message };
    console.error("[request]", e);
    return { error: "Something went wrong. Please try again." };
  }
}

/** Development stand-in for Paystack's payment page. */
export async function payDemo(form: FormData) {
  if (!mockAllowed()) throw new Error("Not available.");
  const reference = String(form.get("reference")), key = String(form.get("k"));
  const order = await orderByReference(reference);
  if (!order || order.accessToken !== key) redirect("/");
  await confirmPayment(reference, async () => ({ status: "success", amountKobo: order.totalKobo, currency: "NGN" }));
  redirect(`/order/${orderNo(order.id)}?k=${key}`);
}
