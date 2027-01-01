import { execSync } from "node:child_process";
import { createHmac } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { closeDb, getDb } from "@/lib/db";
import { confirmPayment, validSignature } from "@/lib/paystack";
import { createOrder, markPaid, moveOrder, orderByNo, releaseExpired, trackOrder } from "@/lib/orders";
import { orderNo } from "@/lib/orderState";
import { categories, orders, products } from "@/lib/schema";

process.env.DATABASE_URL = "postgres://localhost:5432/spv_test";
let productId = 0, carId = 0;

beforeAll(async () => {
  execSync("tsx scripts/migrate.ts", { env: process.env, stdio: "ignore" });
});
beforeEach(async () => {
  const db = getDb();
  await db.execute(sql`truncate order_items, orders, showroom_tags, showroom_scenes, product_media, products, categories, delivery_zones restart identity cascade`);
  const [buy, reserve] = await db.insert(categories).values([{ name: "Furniture", slug: "furniture" }, { name: "Cars", slug: "cars", sellingMode: "reserve" as const }]).returning();
  const row = { priceKobo: 5_000_000, quantity: 1, status: "published" as const };
  const [a, b] = await db.insert(products).values([{ ...row, categoryId: buy.id, name: "Chair", slug: "chair" }, { ...row, categoryId: reserve.id, name: "Car", slug: "car" }]).returning();
  productId = a.id; carId = b.id;
});
afterAll(closeDb);

const input = (id = productId) => ({ items: [{ id, qty: 1 }], name: "Test Shopper", phone: "08012345678", email: "shopper@example.com", method: "pickup", zoneId: null, address: "", note: "" });
const stock = async () => (await getDb().select().from(products).where(eq(products.id, productId)))[0].quantity;
const later = () => new Date(Date.now() + 31 * 60_000);

describe("orders", () => {
  it("lets only one of two shoppers take the last item", async () => {
    const results = await Promise.allSettled([createOrder(input()), createOrder(input())]);
    expect(results.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
    expect(await stock()).toBe(0);
  });
  it("prices from the database and refuses reserve-only items", async () => {
    const order = await createOrder({ ...input(), items: [{ id: productId, qty: 1, priceKobo: 1 }] });
    expect(order.totalKobo).toBe(5_000_000);
    await expect(createOrder(input(carId))).rejects.toThrow("no longer for sale");
  });
  it("marks paid once, even when told twice at the same time", async () => {
    const o = await createOrder(input());
    const both = await Promise.all([markPaid(o.reference, o.totalKobo, "NGN"), markPaid(o.reference, o.totalKobo, "NGN")]);
    expect(both.every((r) => r.ok)).toBe(true);
    expect(await stock()).toBe(0);
  });
  it("does not accept a short payment, another currency or a failed charge", async () => {
    const o = await createOrder(input());
    expect((await markPaid(o.reference, o.totalKobo - 1, "NGN")).ok).toBe(false);
    expect((await markPaid(o.reference, o.totalKobo, "USD")).ok).toBe(false);
    expect((await confirmPayment(o.reference, async () => ({ status: "failed", amountKobo: o.totalKobo, currency: "NGN" }))).ok).toBe(false);
    const saved = await orderByNo(orderNo(o.id));
    expect(saved).toMatchObject({ payment: "pending", needsReview: true });
  });
  it("returns stock when a hold expires, and flags a late payment if the item has gone", async () => {
    const first = await createOrder(input());
    await releaseExpired(later());
    expect(await stock()).toBe(1);
    await createOrder(input());
    const late = await markPaid(first.reference, first.totalKobo, "NGN");
    expect(late.order).toMatchObject({ payment: "paid", needsReview: true, stockHeld: false });
    expect(await stock()).toBe(0);
  });
  it("takes the item back for a late payment when it is still there", async () => {
    const o = await createOrder(input());
    await releaseExpired(later());
    expect((await markPaid(o.reference, o.totalKobo, "NGN")).order).toMatchObject({ status: "new", stockHeld: true });
    expect(await stock()).toBe(0);
  });
  it("only moves paid orders forward, restocks a cancellation once, and tracks by number and phone", async () => {
    const o = await createOrder(input());
    await expect(moveOrder(o.id, "packed")).rejects.toThrow("not been paid");
    await moveOrder(o.id, "cancelled");
    await expect(moveOrder(o.id, "cancelled")).rejects.toThrow();
    await releaseExpired(later());
    expect(await stock()).toBe(1);
    expect(await trackOrder(orderNo(o.id), "+234 801 234 5678")).toBeTruthy();
    expect(await trackOrder(orderNo(o.id), "08099999999")).toBeUndefined();
    expect((await getDb().select().from(orders)).length).toBe(1);
  });
});

describe("webhook signatures", () => {
  it("accepts correctly signed bodies in both formats and rejects the rest", () => {
    process.env.PAYSTACK_SECRET_KEY = "sk_test_unit"; process.env.PAYSTACK_WEBHOOK_SECRET = "whsec_unit";
    const body = '{"event":"charge.success"}';
    const legacy = createHmac("sha512", "sk_test_unit").update(body).digest("hex");
    const signed = createHmac("sha512", "whsec_unit").update(`1700000000.${body}`).digest("hex");
    expect(validSignature(body, legacy, null)).toBe(true);
    expect(validSignature(body, null, `t=1700000000,v1=key1:${signed}`)).toBe(true);
    expect(validSignature(body + " ", legacy, `t=1700000000,v1=key1:${signed}`)).toBe(false);
    expect(validSignature(body, null, null)).toBe(false);
    delete process.env.PAYSTACK_SECRET_KEY; delete process.env.PAYSTACK_WEBHOOK_SECRET;
  });
});
