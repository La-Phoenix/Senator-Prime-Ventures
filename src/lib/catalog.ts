import { and, asc, count, desc, eq, inArray, ne } from "drizzle-orm";
import { z } from "zod";
import { MAX_IMAGES } from "./constants";
import { getDb } from "./db";
import { nairaToKobo, slugify } from "./money";
import { categories, productMedia, products, type AttributeField } from "./schema";
import { isOurMediaUrl } from "./storage";
import { isCalendarUrl } from "./stays";

export type Result<T = { id: number }> = ({ ok: true } & T) | { ok: false; error: string };
const fail = (error: string) => ({ ok: false as const, error });

const fieldSchema = z.object({
  label: z.string().trim().min(1, "Every field needs a name.").max(40),
  type: z.enum(["text", "number", "select"]),
  options: z.array(z.string().trim().min(1).max(40)).max(30).default([]),
  required: z.boolean().default(false),
});
const categorySchema = z.object({
  name: z.string().trim().min(2, "Give the category a name of at least 2 letters.").max(50),
  sellingMode: z.enum(["buy", "reserve", "enquiry", "stay"]),
  fields: z.array(fieldSchema).max(20),
});

async function uniqueSlug(table: typeof categories | typeof products, name: string, exceptId = 0) {
  const base = slugify(name) || "item";
  for (let n = 1; ; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    const [hit] = await getDb().select({ id: table.id }).from(table).where(and(eq(table.slug, slug), ne(table.id, exceptId))).limit(1);
    if (!hit) return slug;
  }
}

export const listCategories = () => getDb().select().from(categories).orderBy(asc(categories.position), asc(categories.id));
export async function getCategory(id: number) { return (await getDb().select().from(categories).where(eq(categories.id, id)))[0]; }

export async function saveCategory(input: unknown, id?: number): Promise<Result> {
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const { name, sellingMode } = parsed.data;
  const existing = id ? await getCategory(id) : undefined;
  if (id && !existing) return fail("That category no longer exists.");
  const keys = new Set<string>();
  const fields: AttributeField[] = [];
  for (const f of parsed.data.fields) {
    // Keep the old key when a label is unchanged so saved product values stay attached.
    const key = existing?.fields.find((o) => o.label === f.label)?.key ?? slugify(f.label).replaceAll("-", "_");
    if (!key || keys.has(key)) return fail(`The field name “${f.label}” is repeated or has no letters.`);
    keys.add(key);
    if (f.type === "select" && !f.options.length) return fail(`Add at least one choice for “${f.label}”.`);
    fields.push({ ...f, key, options: f.type === "select" ? f.options : [] });
  }
  const db = getDb();
  if (id) {
    await db.update(categories).set({ name, sellingMode, fields }).where(eq(categories.id, id));
    return { ok: true, id };
  }
  const [{ total }] = await db.select({ total: count() }).from(categories);
  const [row] = await db.insert(categories).values({ name, sellingMode, fields, slug: await uniqueSlug(categories, name), position: total }).returning({ id: categories.id });
  return { ok: true, id: row.id };
}

export async function setCategoryVisible(id: number, visible: boolean) { await getDb().update(categories).set({ visible }).where(eq(categories.id, id)); }

export async function moveCategory(id: number, direction: -1 | 1) {
  const all = await listCategories();
  const from = all.findIndex((c) => c.id === id), to = from + direction;
  if (from < 0 || to < 0 || to >= all.length) return;
  [all[from], all[to]] = [all[to], all[from]];
  await getDb().transaction(async (tx) => {
    for (const [position, c] of all.entries()) await tx.update(categories).set({ position }).where(eq(categories.id, c.id));
  });
}

export async function deleteCategory(id: number): Promise<Result> {
  const [{ total }] = await getDb().select({ total: count() }).from(products).where(eq(products.categoryId, id));
  if (total) return fail(`This category has ${total} product${total === 1 ? "" : "s"}. Move or delete them first, or hide the category.`);
  await getDb().delete(categories).where(eq(categories.id, id));
  return { ok: true, id };
}

const productSchema = z.object({
  categoryId: z.number().int().positive(),
  name: z.string().trim().min(2, "Give the product a name.").max(120),
  description: z.string().trim().max(4000),
  price: z.string(),
  quantity: z.number("Quantity must be a whole number.").int("Quantity must be a whole number.").min(0).max(100000),
  condition: z.enum(["new", "used"]),
  attributes: z.record(z.string(), z.string().max(200)),
  images: z.array(z.string()).max(MAX_IMAGES, `Use at most ${MAX_IMAGES} photos.`),
  video: z.string().nullable(),
  publish: z.boolean(),
  guests: z.number().int().min(1, "Guests must be at least 1.").max(50).default(2),
  caution: z.string().default(""),
  calendarUrl: z.string().trim().max(500).default(""),
});
export type ProductInput = z.input<typeof productSchema>;

function checkPublishable(images: string[], fields: AttributeField[], values: Record<string, string>, mode: string, priceKobo: number) {
  if (mode === "buy" && !priceKobo) return "Enter a price before publishing something sold with Buy now.";
  if (!images.length) return "Add at least one photo before publishing.";
  const missing = fields.find((f) => f.required && !values[f.key]);
  return missing ? `Fill in “${missing.label}” before publishing.` : null;
}

export async function saveProduct(input: unknown, id?: number): Promise<Result> {
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const p = parsed.data;
  const category = await getCategory(p.categoryId);
  if (!category) return fail("Choose a category.");
  // Empty or 0 means price on request.
  const amount = (s: string) => (!s.trim() || s.trim() === "0" ? 0 : nairaToKobo(s));
  const priceKobo = amount(p.price), cautionKobo = amount(p.caution);
  if (priceKobo === null || cautionKobo === null) return fail("Enter amounts in Naira, for example 185,000, or leave the box empty.");
  const stay = category.sellingMode === "stay";
  if (stay && p.calendarUrl && !isCalendarUrl(p.calendarUrl)) return fail("Use the calendar link from Airbnb, Booking.com or Vrbo. It starts with https://");
  if (!p.images.every((u) => isOurMediaUrl(u, "image")) || (p.video && !isOurMediaUrl(p.video, "video"))) return fail("Upload photos and videos using the buttons on this page.");
  const attributes: Record<string, string> = {};
  for (const f of category.fields) {
    const value = p.attributes[f.key]?.trim();
    if (!value) continue;
    if (f.type === "number" && !Number.isFinite(Number(value))) return fail(`“${f.label}” must be a number.`);
    if (f.type === "select" && !f.options.includes(value)) return fail(`Choose a listed value for “${f.label}”.`);
    attributes[f.key] = value;
  }
  if (p.publish) {
    const problem = checkPublishable(p.images, category.fields, attributes, category.sellingMode, priceKobo);
    if (problem) return fail(problem);
  }
  const slug = await uniqueSlug(products, p.name, id);
  const row = { categoryId: p.categoryId, name: p.name, description: p.description, priceKobo, quantity: stay ? 1 : p.quantity, condition: p.condition,
    guests: p.guests, cautionKobo: stay ? cautionKobo : 0, calendarUrl: stay ? p.calendarUrl : "", attributes, status: p.publish ? "published" as const : "draft" as const, updatedAt: new Date() };
  return getDb().transaction(async (tx): Promise<Result> => {
    let productId = id;
    if (productId) {
      // The slug is kept on edit so shared links keep working.
      const updated = await tx.update(products).set(row).where(eq(products.id, productId)).returning({ id: products.id });
      if (!updated.length) return fail("That product no longer exists.");
      await tx.delete(productMedia).where(eq(productMedia.productId, productId));
    } else {
      [{ id: productId }] = await tx.insert(products).values({ ...row, slug }).returning({ id: products.id });
    }
    const media = [
      ...p.images.map((url, position) => ({ productId: productId!, kind: "image" as const, url, position })),
      ...(p.video ? [{ productId: productId!, kind: "video" as const, url: p.video, position: p.images.length }] : []),
    ];
    if (media.length) await tx.insert(productMedia).values(media);
    return { ok: true, id: productId! };
  });
}

export async function listProducts() {
  const db = getDb();
  const rows = await db.select({ product: products, category: categories.name }).from(products).innerJoin(categories, eq(products.categoryId, categories.id)).orderBy(desc(products.updatedAt));
  const media = rows.length ? await db.select().from(productMedia).where(inArray(productMedia.productId, rows.map((r) => r.product.id))).orderBy(asc(productMedia.position)) : [];
  return rows.map((r) => {
    const mine = media.filter((m) => m.productId === r.product.id);
    return { ...r.product, category: r.category, cover: mine.find((m) => m.kind === "image")?.url, hasVideo: mine.some((m) => m.kind === "video") };
  });
}

export async function getProduct(id: number) {
  const [product] = await getDb().select().from(products).where(eq(products.id, id));
  if (!product) return undefined;
  const media = await getDb().select().from(productMedia).where(eq(productMedia.productId, id)).orderBy(asc(productMedia.position));
  return { ...product, images: media.filter((m) => m.kind === "image").map((m) => m.url), video: media.find((m) => m.kind === "video")?.url ?? null };
}

export async function setProductPublished(id: number, publish: boolean): Promise<Result> {
  const product = await getProduct(id);
  if (!product) return fail("That product no longer exists.");
  if (publish) {
    const category = await getCategory(product.categoryId);
    const problem = checkPublishable(product.images, category.fields, product.attributes, category.sellingMode, product.priceKobo);
    if (problem) return fail(problem);
  }
  await getDb().update(products).set({ status: publish ? "published" : "draft", updatedAt: new Date() }).where(eq(products.id, id));
  return { ok: true, id };
}
export async function deleteProduct(id: number) { await getDb().delete(products).where(eq(products.id, id)); }
