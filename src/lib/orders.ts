import { randomBytes } from "node:crypto";
import { and, asc, desc, eq, gt, gte, inArray, lt, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb, type Db } from "./db";
import { canMove, idFromNo, type Status } from "./orderState";
import { normalizePhone } from "./phone";
import { overlaps } from "./stayDates";
import { takenRanges } from "./stays";
import { categories, deliveryZones, orderItems, orders, products } from "./schema";

/** How long stock is held for someone who has started paying. */
export const HOLD_MINUTES = 30;
export type Order = typeof orders.$inferSelect;
export class OrderError extends Error {}
type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

export const checkoutSchema = z.object({
  items: z.array(z.object({ id: z.number().int().positive(), qty: z.number().int().min(1).max(100) })).min(1, "Your bag is empty.").max(50),
  name: z.string().trim().min(2, "Enter your full name.").max(80),
  phone: z.string().transform((v, ctx) => normalizePhone(v) ?? (ctx.addIssue({ code: "custom", message: "Enter a Nigerian phone number, for example 08012345678." }), z.NEVER)),
  email: z.email("Enter a valid email for your receipt.").max(120),
  method: z.enum(["delivery", "pickup"]),
  zoneId: z.number().int().nullable(),
  address: z.string().trim().max(300),
  note: z.string().trim().max(300),
}).refine((v) => v.method === "pickup" || v.address.length >= 5, { message: "Enter your delivery address.", path: ["address"] });

/** Current facts for a bag. The browser's copy of names and prices is never trusted. */
export async function bagProducts(ids: number[]) {
  if (!ids.length) return [];
  return getDb().select({ id: products.id, name: products.name, priceKobo: products.priceKobo, quantity: products.quantity }).from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(and(inArray(products.id, ids), eq(products.status, "published"), eq(categories.visible, true), eq(categories.sellingMode, "buy"), gt(products.priceKobo, 0)));
}

export async function createOrder(input: unknown): Promise<Order> {
  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) throw new OrderError(parsed.error.issues[0].message);
  const v = parsed.data;
  await releaseExpired();
  const wanted = new Map<number, number>();
  for (const l of v.items) wanted.set(l.id, (wanted.get(l.id) ?? 0) + l.qty);
  const found = new Map((await bagProducts([...wanted.keys()])).map((p) => [p.id, p]));
  let subtotalKobo = 0;
  for (const [id, qty] of wanted) {
    const p = found.get(id);
    if (!p) throw new OrderError("Something in your bag is no longer for sale. Remove it and try again.");
    if (p.quantity < qty) throw new OrderError(p.quantity ? `Only ${p.quantity} of ${p.name} left.` : `${p.name} has just sold out.`);
    subtotalKobo += p.priceKobo * qty;
  }
  let deliveryKobo = 0, zoneName = "Pickup";
  if (v.method === "delivery") {
    const [zone] = await getDb().select().from(deliveryZones).where(and(eq(deliveryZones.id, v.zoneId ?? 0), eq(deliveryZones.active, true)));
    if (!zone) throw new OrderError("Choose a delivery area.");
    deliveryKobo = zone.feeKobo; zoneName = zone.name;
  }
  return getDb().transaction(async (tx) => {
    // Conditional update: two shoppers cannot both take the last one. A fixed order avoids deadlocks.
    for (const [id, qty] of [...wanted].sort((a, b) => a[0] - b[0])) {
      const taken = await tx.update(products).set({ quantity: sql`${products.quantity} - ${qty}` }).where(and(eq(products.id, id), gte(products.quantity, qty))).returning({ id: products.id });
      if (!taken.length) throw new OrderError(`${found.get(id)!.name} has just sold out.`);
    }
    const [order] = await tx.insert(orders).values({
      reference: `SPV-${Date.now().toString(36)}-${randomBytes(6).toString("hex")}`, accessToken: randomBytes(16).toString("hex"),
      name: v.name, phone: v.phone, email: v.email, method: v.method, zoneName, address: v.method === "delivery" ? v.address : "", note: v.note,
      subtotalKobo, deliveryKobo, totalKobo: subtotalKobo + deliveryKobo,
    }).returning();
    await tx.insert(orderItems).values([...wanted].map(([id, qty]) => ({ orderId: order.id, productId: id, name: found.get(id)!.name, qty, unitKobo: found.get(id)!.priceKobo })));
    return order;
  });
}

async function restock(tx: Tx, orderId: number) {
  // A stay has no stock: cancelling it frees the nights by itself.
  const [o] = await tx.select({ stayFrom: orders.stayFrom }).from(orders).where(eq(orders.id, orderId));
  if (o?.stayFrom) return;
  for (const it of await tx.select().from(orderItems).where(eq(orderItems.orderId, orderId)).orderBy(asc(orderItems.productId)))
    if (it.productId) await tx.update(products).set({ quantity: sql`${products.quantity} + ${it.qty}` }).where(eq(products.id, it.productId));
}

/** Free the stock of one unpaid order. Safe to call twice. */
export async function releaseOrder(id: number) {
  await getDb().transaction(async (tx) => {
    const claimed = await tx.update(orders).set({ status: "cancelled", stockHeld: false }).where(and(eq(orders.id, id), ne(orders.payment, "paid"), eq(orders.stockHeld, true))).returning({ id: orders.id });
    if (claimed.length) await restock(tx, id);
  });
}
export const staleOrders = (now = new Date()) => getDb().select().from(orders).where(and(ne(orders.payment, "paid"), eq(orders.stockHeld, true), eq(orders.status, "new"), lt(orders.createdAt, new Date(now.getTime() - HOLD_MINUTES * 60_000))));
export async function releaseExpired(now = new Date()) { for (const o of await staleOrders(now)) await releaseOrder(o.id); }

/** Idempotent: the webhook and the return page may both call this at once. */
export async function markPaid(reference: string, paidKobo: number, currency: string): Promise<{ ok: boolean; order?: Order }> {
  const db = getDb();
  const [order] = await db.select().from(orders).where(eq(orders.reference, reference));
  if (!order) return { ok: false };
  if (order.payment === "paid") return { ok: true, order };
  if (paidKobo !== order.totalKobo || currency !== "NGN") {
    await db.update(orders).set({ needsReview: true }).where(eq(orders.id, order.id));
    return { ok: false, order };
  }
  return db.transaction(async (tx) => {
    const [claimed] = await tx.update(orders).set({ payment: "paid", paidAt: new Date() }).where(and(eq(orders.id, order.id), ne(orders.payment, "paid"))).returning();
    if (!claimed) return { ok: true, order };
    let { stockHeld, needsReview, status } = claimed;
    if (!stockHeld && claimed.stayFrom) {
      const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, order.id));
      const productId = items.find((i) => i.productId)?.productId ?? 0;
      await tx.select({ id: products.id }).from(products).where(eq(products.id, productId)).for("update");
      const wanted = { from: claimed.stayFrom, to: claimed.stayTo! };
      if (productId && !(await takenRanges(productId, tx, order.id)).some((r) => overlaps(r, wanted))) stockHeld = true;
      else needsReview = true;
      if (status === "cancelled") status = "new";
    } else if (!stockHeld) {
      // Paid after the hold ran out: take the stock again if it is all still there, else flag it for the owner.
      const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, order.id)).orderBy(asc(orderItems.productId));
      const stock = await tx.select({ id: products.id, quantity: products.quantity }).from(products).where(inArray(products.id, items.map((i) => i.productId ?? 0))).for("update");
      if (items.every((i) => (stock.find((s) => s.id === i.productId)?.quantity ?? 0) >= i.qty)) {
        for (const i of items) await tx.update(products).set({ quantity: sql`${products.quantity} - ${i.qty}` }).where(eq(products.id, i.productId!));
        stockHeld = true;
      } else needsReview = true;
      if (status === "cancelled") status = "new";
    }
    const [fresh] = await tx.update(orders).set({ stockHeld, needsReview, status }).where(eq(orders.id, order.id)).returning();
    return { ok: true, order: fresh };
  });
}

export async function moveOrder(id: number, to: Status) {
  await getDb().transaction(async (tx) => {
    const [o] = await tx.select().from(orders).where(eq(orders.id, id)).for("update");
    if (!o) throw new OrderError("Order not found.");
    if (!canMove(o.status, to)) throw new OrderError("That order cannot move to that step.");
    // A confirmed stay request is paid for directly, so it can move on without an online payment.
    if (to !== "cancelled" && o.payment !== "paid" && !(o.stayFrom && o.totalKobo === 0 && o.stockHeld)) throw new OrderError("This order has not been paid yet.");
    // Goods that never left come back into stock; once out for delivery the owner restocks by hand.
    const giveBack = to === "cancelled" && o.stockHeld && (o.status === "new" || o.status === "packed");
    if (giveBack) await restock(tx, id);
    await tx.update(orders).set({ status: to, stockHeld: giveBack ? false : o.stockHeld }).where(eq(orders.id, id));
  });
}

async function withItems<T extends Order>(list: T[]) {
  const items = list.length ? await getDb().select().from(orderItems).where(inArray(orderItems.orderId, list.map((o) => o.id))) : [];
  return list.map((o) => ({ ...o, items: items.filter((i) => i.orderId === o.id) }));
}
export const listOrders = async (status?: Status) => withItems(await getDb().select().from(orders).where(status ? eq(orders.status, status) : undefined).orderBy(desc(orders.id)).limit(200));
export async function orderByNo(no: string) {
  const [o] = await getDb().select().from(orders).where(eq(orders.id, idFromNo(no)));
  return o ? (await withItems([o]))[0] : undefined;
}
export async function orderByReference(reference: string) { return (await getDb().select().from(orders).where(eq(orders.reference, reference)))[0]; }
/** Tracking needs both the number and the phone used, so order numbers cannot be guessed through. */
export async function trackOrder(no: string, phone: string) {
  const o = await orderByNo(no);
  return o && o.phone === normalizePhone(phone) ? o : undefined;
}

export const listZones = (activeOnly = false) => getDb().select().from(deliveryZones).where(activeOnly ? eq(deliveryZones.active, true) : undefined).orderBy(asc(deliveryZones.id));
