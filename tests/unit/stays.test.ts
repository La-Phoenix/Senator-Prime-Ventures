import { execSync } from "node:child_process";
import { sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { closeDb, getDb } from "@/lib/db";
import { buildIcal, parseIcal } from "@/lib/ical";
import { markPaid, moveOrder, orderByNo, releaseExpired } from "@/lib/orders";
import { orderNo } from "@/lib/orderState";
import { receiptData } from "@/lib/receipt";
import { categories, products } from "@/lib/schema";
import { addDays, todayInLagos } from "@/lib/stayDates";
import { confirmRequest, createBooking, createRequest, isCalendarUrl, syncCalendar, takenRanges } from "@/lib/stays";

process.env.DATABASE_URL = "postgres://localhost:5432/spv_test";
let flat = 0;
const day = (n: number) => addDays(todayInLagos(), n);
const later = () => new Date(Date.now() + 31 * 60_000);
const input = (from = 10, to = 13, guests = 2) => ({ productId: flat, from: day(from), to: day(to), guests, name: "Test Guest", phone: "08012345678", email: "guest@example.com", note: "" });

beforeAll(() => { execSync("tsx scripts/migrate.ts", { env: process.env, stdio: "ignore" }); });
beforeEach(async () => {
  const db = getDb();
  await db.execute(sql`truncate stay_blocks, order_items, orders, showroom_tags, showroom_scenes, product_media, products, categories, delivery_zones restart identity cascade`);
  const [c] = await db.insert(categories).values({ name: "Shortlets", slug: "shortlets", sellingMode: "stay" }).returning();
  const [p] = await db.insert(products).values({ categoryId: c.id, name: "Flat", slug: "flat", priceKobo: 10_000_000, cautionKobo: 5_000_000, guests: 4, status: "published" }).returning();
  flat = p.id;
});
afterAll(closeDb);

describe("stays", () => {
  it("gives the same nights to only one of two guests, and allows back-to-back stays", async () => {
    const results = await Promise.allSettled([createBooking(input()), createBooking(input(12, 14))]);
    expect(results.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
    const [taken] = await takenRanges(flat);
    await expect(createBooking({ ...input(), from: taken.to, to: addDays(taken.to, 2) })).resolves.toBeTruthy();
  });
  it("prices by the night plus deposit, and puts both on the receipt", async () => {
    const o = await createBooking(input());
    expect(o.totalKobo).toBe(35_000_000);
    await markPaid(o.reference, o.totalKobo, "NGN");
    const r = receiptData((await orderByNo(orderNo(o.id)))!);
    expect(r.lines.map((l) => l.total)).toEqual(["₦300,000", "₦50,000"]);
    expect(r.total).toBe("₦350,000");
  });
  it("refuses past dates, too many guests and listings without a price", async () => {
    await expect(createBooking(input(-2, 1))).rejects.toThrow("past");
    await expect(createBooking(input(5, 5))).rejects.toThrow("after check-in");
    await expect(createBooking(input(5, 7, 9))).rejects.toThrow("up to 4");
    await getDb().update(products).set({ priceKobo: 0 });
    await expect(createBooking(input())).rejects.toThrow("on request");
  });
  it("frees the nights when unpaid or cancelled, and flags a late payment for nights since taken", async () => {
    const first = await createBooking(input());
    await releaseExpired(later());
    expect(await takenRanges(flat)).toHaveLength(0);
    const second = await createBooking(input());
    expect((await markPaid(first.reference, first.totalKobo, "NGN")).order).toMatchObject({ payment: "paid", needsReview: true, stockHeld: false });
    await moveOrder(second.id, "cancelled");
    expect(await takenRanges(flat)).toHaveLength(0);
    expect((await getDb().select().from(products))[0].quantity).toBe(1);
  });
  it("holds no nights for a request until the owner confirms, and never confirms a clash", async () => {
    await getDb().update(products).set({ priceKobo: 0, cautionKobo: 0 });
    const a = await createRequest(input()), b = await createRequest(input(11, 14));
    expect(await takenRanges(flat)).toHaveLength(0);
    await expect(moveOrder(a.id, "out")).rejects.toThrow();
    await confirmRequest(a.id);
    await expect(confirmRequest(b.id)).rejects.toThrow("already taken");
    await releaseExpired(later());
    expect(await takenRanges(flat)).toHaveLength(1);
    await moveOrder(a.id, "out");
    await moveOrder(a.id, "cancelled");
    expect(await takenRanges(flat)).toHaveLength(0);
  });
  it("imports a linked calendar and keeps known nights if the link breaks", async () => {
    const url = "https://www.airbnb.com/calendar/ical/1.ics?s=x";
    await getDb().update(products).set({ calendarUrl: url });
    const feed = buildIcal([{ uid: "a", from: day(20), to: day(23) }]);
    expect(await syncCalendar(flat, async () => new Response(feed))).toBe(1);
    await expect(syncCalendar(flat, async () => new Response("<html>error</html>"))).rejects.toThrow("did not return");
    expect(await takenRanges(flat)).toEqual([{ from: day(20), to: day(23) }]);
    await expect(createBooking(input(21, 22))).rejects.toThrow("taken");
  });
  it("reads folded and one-day events and only trusts known calendar sites", () => {
    expect(parseIcal("BEGIN:VEVENT\r\nDTSTART;VALUE=DATE:20270\r\n 301\r\nEND:VEVENT")).toEqual([{ from: "2027-03-01", to: "2027-03-02" }]);
    expect(isCalendarUrl("https://www.airbnb.com/calendar/ical/1.ics")).toBe(true);
    for (const bad of ["http://www.airbnb.com/x", "https://airbnb.com.evil.io/x", "https://localhost/x", "https://evilairbnb.com/x"]) expect(isCalendarUrl(bad)).toBe(false);
  });
});
