import { createHmac, randomBytes } from "node:crypto";
import { and, asc, eq, gt, isNotNull, ne } from "drizzle-orm";
import { z } from "zod";
import { getDb, type Db } from "./db";
import { buildIcal, parseIcal } from "./ical";
import { OrderError, releaseExpired, type Order } from "./orders";
import { normalizePhone } from "./phone";
import { categories, orderItems, orders, products, stayBlocks } from "./schema";
import { getSecret } from "./session";
import { addDays, isDay, MAX_DAYS_AHEAD, MAX_NIGHTS, nightsBetween, overlaps, todayInLagos, type Range } from "./stayDates";

type Reader = Db | Parameters<Parameters<Db["transaction"]>[0]>[0];

const bookingsOf = (db: Reader, productId: number) => db.select({ id: orders.id, from: orders.stayFrom, to: orders.stayTo }).from(orders)
  .innerJoin(orderItems, eq(orderItems.orderId, orders.id))
  .where(and(eq(orderItems.productId, productId), isNotNull(orders.stayFrom), eq(orders.stockHeld, true), ne(orders.status, "cancelled"), gt(orders.stayTo, todayInLagos())));

/** Every range that cannot be booked: paid or held bookings, plus the owner's and imported blocks. */
export async function takenRanges(productId: number, db: Reader = getDb(), exceptOrder = 0): Promise<Range[]> {
  const booked = (await bookingsOf(db, productId)).filter((b) => b.id !== exceptOrder).map((b) => ({ from: b.from!, to: b.to! }));
  const blocked = await db.select({ from: stayBlocks.fromDay, to: stayBlocks.toDay }).from(stayBlocks).where(and(eq(stayBlocks.productId, productId), gt(stayBlocks.toDay, todayInLagos())));
  return [...booked, ...blocked];
}

export const bookingSchema = z.object({
  productId: z.number().int().positive(),
  from: z.string().refine(isDay, "Choose your check-in day."),
  to: z.string().refine(isDay, "Choose your check-out day."),
  guests: z.number().int().min(1, "Add at least one guest."),
  name: z.string().trim().min(2, "Enter your full name.").max(80),
  phone: z.string().transform((v, ctx) => normalizePhone(v) ?? (ctx.addIssue({ code: "custom", message: "Enter a Nigerian phone number, for example 08012345678." }), z.NEVER)),
  email: z.email("Enter a valid email for your receipt.").max(120),
  note: z.string().trim().max(300),
});

/** A request is a stay with nothing to pay yet: the owner agrees a price on WhatsApp, then confirms. */
export const isRequest = (o: { stayFrom: string | null; totalKobo: number }) => !!o.stayFrom && o.totalKobo === 0;

function checkDates(from: string, to: string) {
  const today = todayInLagos(), nights = nightsBetween(from, to);
  if (from < today) throw new OrderError("Check-in cannot be in the past.");
  if (nights < 1) throw new OrderError("Check-out must be after check-in.");
  if (nights > MAX_NIGHTS) throw new OrderError(`Book up to ${MAX_NIGHTS} nights online, or ask us on WhatsApp.`);
  if (to > addDays(today, MAX_DAYS_AHEAD)) throw new OrderError("Those dates are too far ahead to book online.");
  return nights;
}

export const requestSchema = bookingSchema.omit({ email: true });

/** Saves a request for a listing with no price. It holds no nights until the owner confirms it. */
export async function createRequest(input: unknown): Promise<Order> {
  const parsed = requestSchema.safeParse(input);
  if (!parsed.success) throw new OrderError(parsed.error.issues[0].message);
  const v = parsed.data, nights = checkDates(v.from, v.to);
  await syncIfStale(v.productId, 15);
  return getDb().transaction(async (tx) => {
    const [row] = await tx.select({ p: products, mode: categories.sellingMode, visible: categories.visible }).from(products)
      .innerJoin(categories, eq(products.categoryId, categories.id)).where(eq(products.id, v.productId));
    if (!row || row.mode !== "stay" || !row.visible || row.p.status !== "published") throw new OrderError("This stay is not open for booking.");
    if (row.p.priceKobo) throw new OrderError("This stay now has a price. Refresh the page to book it.");
    if (v.guests > row.p.guests) throw new OrderError(`This stay takes up to ${row.p.guests} guests.`);
    if ((await takenRanges(v.productId, tx)).some((r) => overlaps(r, v))) throw new OrderError("Some of those nights are already taken. Choose other dates.");
    const [order] = await tx.insert(orders).values({
      reference: `SPV-${Date.now().toString(36)}-${randomBytes(6).toString("hex")}`, accessToken: randomBytes(16).toString("hex"),
      name: v.name, phone: v.phone, email: "", method: "stay", zoneName: "Stay", note: v.note,
      subtotalKobo: 0, deliveryKobo: 0, totalKobo: 0, stockHeld: false, stayFrom: v.from, stayTo: v.to, guests: v.guests,
    }).returning();
    await tx.insert(orderItems).values({ orderId: order.id, productId: v.productId, name: row.p.name, qty: nights, unitKobo: 0 });
    return order;
  });
}

/** The owner says yes: the nights are closed to everyone else. */
export async function confirmRequest(orderId: number) {
  await getDb().transaction(async (tx) => {
    const [o] = await tx.select().from(orders).where(eq(orders.id, orderId)).for("update");
    if (!o || !isRequest(o) || o.status !== "new") throw new OrderError("That request cannot be confirmed.");
    const [item] = await tx.select().from(orderItems).where(eq(orderItems.orderId, o.id));
    if (!item?.productId) throw new OrderError("That listing no longer exists.");
    await tx.select({ id: products.id }).from(products).where(eq(products.id, item.productId)).for("update");
    if ((await takenRanges(item.productId, tx)).some((r) => overlaps(r, { from: o.stayFrom!, to: o.stayTo! }))) throw new OrderError("Those nights are already taken, so this request cannot be confirmed.");
    await tx.update(orders).set({ stockHeld: true, status: "packed" }).where(eq(orders.id, o.id));
  });
}

export async function createBooking(input: unknown): Promise<Order> {
  const parsed = bookingSchema.safeParse(input);
  if (!parsed.success) throw new OrderError(parsed.error.issues[0].message);
  const v = parsed.data, nights = checkDates(v.from, v.to);
  await releaseExpired();
  await syncIfStale(v.productId, 15);
  return getDb().transaction(async (tx) => {
    // Locking the listing makes two guests asking for the same nights take turns.
    const [row] = await tx.select({ p: products, mode: categories.sellingMode, visible: categories.visible }).from(products)
      .innerJoin(categories, eq(products.categoryId, categories.id)).where(eq(products.id, v.productId)).for("update", { of: products });
    if (!row || row.mode !== "stay" || !row.visible || row.p.status !== "published") throw new OrderError("This stay is not open for booking.");
    if (!row.p.priceKobo) throw new OrderError("This stay is priced on request. Message us on WhatsApp.");
    if (v.guests > row.p.guests) throw new OrderError(`This stay takes up to ${row.p.guests} guests.`);
    if ((await takenRanges(v.productId, tx)).some((r) => overlaps(r, v))) throw new OrderError("Some of those nights have just been taken. Choose other dates.");
    const subtotalKobo = row.p.priceKobo * nights, totalKobo = subtotalKobo + row.p.cautionKobo;
    const [order] = await tx.insert(orders).values({
      reference: `SPV-${Date.now().toString(36)}-${randomBytes(6).toString("hex")}`, accessToken: randomBytes(16).toString("hex"),
      name: v.name, phone: v.phone, email: v.email, method: "stay", zoneName: "Stay", note: v.note,
      subtotalKobo: totalKobo, deliveryKobo: 0, totalKobo, stayFrom: v.from, stayTo: v.to, guests: v.guests,
    }).returning();
    await tx.insert(orderItems).values([
      { orderId: order.id, productId: v.productId, name: row.p.name, qty: nights, unitKobo: row.p.priceKobo },
      ...(row.p.cautionKobo ? [{ orderId: order.id, productId: null, name: "Caution deposit", qty: 1, unitKobo: row.p.cautionKobo }] : []),
    ]);
    return order;
  });
}

const CALENDAR_HOSTS = ["airbnb.com", "airbnb.co.uk", "booking.com", "vrbo.com"];
/** Only known booking sites, so the server cannot be pointed at other addresses. */
export function isCalendarUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.port && CALENDAR_HOSTS.some((h) => url.hostname === h || url.hostname.endsWith(`.${h}`));
  } catch { return false; }
}

export async function syncCalendar(productId: number, get: typeof fetch = fetch): Promise<number> {
  const [p] = await getDb().select().from(products).where(eq(products.id, productId));
  if (!p?.calendarUrl || !isCalendarUrl(p.calendarUrl)) throw new OrderError("Add the calendar link first.");
  const res = await get(p.calendarUrl, { redirect: "error", signal: AbortSignal.timeout(8_000), cache: "no-store" });
  const text = res.ok ? await res.text() : "";
  // A broken answer must never wipe the nights we already know are taken.
  if (!text.includes("BEGIN:VCALENDAR") || text.length > 1_000_000) throw new OrderError("That link did not return a calendar.");
  const ranges = parseIcal(text).filter((r) => r.to > todayInLagos());
  await getDb().transaction(async (tx) => {
    await tx.delete(stayBlocks).where(and(eq(stayBlocks.productId, productId), eq(stayBlocks.source, "ical")));
    if (ranges.length) await tx.insert(stayBlocks).values(ranges.map((r) => ({ productId, fromDay: r.from, toDay: r.to, source: "ical" as const, note: "From linked calendar" })));
    await tx.update(products).set({ calendarSyncedAt: new Date() }).where(eq(products.id, productId));
  });
  return ranges.length;
}

export async function syncIfStale(productId: number, minutes: number) {
  const [p] = await getDb().select({ url: products.calendarUrl, at: products.calendarSyncedAt }).from(products).where(eq(products.id, productId));
  if (!p?.url || (p.at && Date.now() - p.at.getTime() < minutes * 60_000)) return;
  try { await syncCalendar(productId); } catch (e) { console.error("[calendar]", productId, (e as Error).message); }
}

export const listBlocks = (productId: number) => getDb().select().from(stayBlocks).where(and(eq(stayBlocks.productId, productId), gt(stayBlocks.toDay, todayInLagos()))).orderBy(asc(stayBlocks.fromDay));
export async function addBlock(productId: number, from: string, to: string, note: string): Promise<string | null> {
  if (!isDay(from) || !isDay(to) || to <= from) return "Choose a start day and a later end day.";
  await getDb().insert(stayBlocks).values({ productId, fromDay: from, toDay: to, note: note.slice(0, 80) });
  return null;
}
export const removeBlock = (id: number) => getDb().delete(stayBlocks).where(and(eq(stayBlocks.id, id), eq(stayBlocks.source, "manual")));

export const calendarKey = (productId: number) => createHmac("sha256", getSecret()).update(`calendar:${productId}`).digest("hex").slice(0, 32);
/** Our bookings and manual blocks, for Airbnb to import. Imported nights are left out so they do not echo back. */
export async function exportCalendar(productId: number) {
  const booked = await bookingsOf(getDb(), productId);
  const manual = (await listBlocks(productId)).filter((b) => b.source === "manual");
  return buildIcal([...booked.map((b) => ({ uid: `booking-${b.id}`, from: b.from!, to: b.to! })), ...manual.map((b) => ({ uid: `block-${b.id}`, from: b.fromDay, to: b.toDay }))]);
}
