import { and, asc, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { getDb } from "./db";
import { categories, productMedia, products } from "./schema";

/** Everything here is public, so only published products in visible categories are returned. */
const live = and(eq(products.status, "published"), eq(categories.visible, true));

export const visibleCategories = () => getDb().select().from(categories).where(eq(categories.visible, true)).orderBy(asc(categories.position), asc(categories.id));

export type Sort = "new" | "low" | "high";
export async function publicProducts(opts: { categoryId?: number; search?: string; sort?: Sort; limit?: number } = {}) {
  const db = getDb();
  const term = opts.search ? `%${opts.search.replace(/[\\%_]/g, "\\$&")}%` : null;
  const order = opts.sort === "low" ? sql`nullif(${products.priceKobo}, 0) asc nulls last` : opts.sort === "high" ? sql`nullif(${products.priceKobo}, 0) desc nulls last` : desc(products.createdAt);
  const rows = await db.select({ product: products, category: categories.name, sellingMode: categories.sellingMode }).from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(and(live, opts.categoryId ? eq(products.categoryId, opts.categoryId) : undefined, term ? or(ilike(products.name, term), ilike(categories.name, term), ilike(products.description, term)) : undefined))
    .orderBy(order, desc(products.id)).limit(opts.limit ?? 200);
  const media = rows.length ? await db.select().from(productMedia).where(and(inArray(productMedia.productId, rows.map((r) => r.product.id)), eq(productMedia.kind, "image"))).orderBy(asc(productMedia.position)) : [];
  return rows.map((r) => ({ ...r.product, category: r.category, sellingMode: r.sellingMode, cover: media.find((m) => m.productId === r.product.id)?.url }));
}
export type PublicProduct = Awaited<ReturnType<typeof publicProducts>>[number];

export async function publicProduct(slug: string) {
  const db = getDb();
  const [row] = await db.select({ product: products, category: categories }).from(products).innerJoin(categories, eq(products.categoryId, categories.id)).where(and(live, eq(products.slug, slug)));
  if (!row) return undefined;
  const media = await db.select().from(productMedia).where(eq(productMedia.productId, row.product.id)).orderBy(asc(productMedia.position));
  return { ...row.product, category: row.category, images: media.filter((m) => m.kind === "image").map((m) => m.url), video: media.find((m) => m.kind === "video")?.url ?? null };
}
