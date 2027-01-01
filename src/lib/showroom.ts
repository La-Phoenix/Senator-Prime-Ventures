import { and, asc, count, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import type { Result } from "./catalog";
import { getDb } from "./db";
import { categories, products, showroomScenes, showroomTags } from "./schema";
import { isOurMediaUrl } from "./storage";

const fail = (error: string) => ({ ok: false as const, error });

export async function addScene(name: string, image: string): Promise<Result> {
  const clean = name.trim().slice(0, 40);
  if (clean.length < 2) return fail("Give the scene a name, for example Lounge.");
  if (!isOurMediaUrl(image, "image")) return fail("Upload a photo for the scene.");
  const [{ total }] = await getDb().select({ total: count() }).from(showroomScenes);
  const [row] = await getDb().insert(showroomScenes).values({ name: clean, image, position: total }).returning({ id: showroomScenes.id });
  return { ok: true, id: row.id };
}

const tagSchema = z.object({ sceneId: z.number().int().positive(), productId: z.number().int().positive(), x: z.number().min(0).max(100), y: z.number().min(0).max(100) });

/** Place a product on a scene; tagging the same product again moves it. */
export async function placeTag(input: unknown): Promise<Result> {
  const parsed = tagSchema.safeParse(input);
  if (!parsed.success) return fail("Choose a product, then tap on the photo.");
  const t = { ...parsed.data, x: Math.round(parsed.data.x), y: Math.round(parsed.data.y) };
  const db = getDb();
  const [scene] = await db.select({ id: showroomScenes.id }).from(showroomScenes).where(eq(showroomScenes.id, t.sceneId));
  const [product] = await db.select({ id: products.id }).from(products).where(eq(products.id, t.productId));
  if (!scene || !product) return fail("That scene or product no longer exists.");
  const [row] = await db.insert(showroomTags).values(t).onConflictDoUpdate({ target: [showroomTags.sceneId, showroomTags.productId], set: { x: t.x, y: t.y } }).returning({ id: showroomTags.id });
  return { ok: true, id: row.id };
}
export const removeTag = (id: number) => getDb().delete(showroomTags).where(eq(showroomTags.id, id));
export const removeScene = (id: number) => getDb().delete(showroomScenes).where(eq(showroomScenes.id, id));
export const setSceneVisible = (id: number, visible: boolean) => getDb().update(showroomScenes).set({ visible }).where(eq(showroomScenes.id, id));

/** With publicOnly, shoppers never see hidden scenes, drafts, or products in hidden categories. */
export async function listScenes(publicOnly: boolean) {
  const db = getDb();
  const scenes = await db.select().from(showroomScenes).where(publicOnly ? eq(showroomScenes.visible, true) : undefined).orderBy(asc(showroomScenes.position), asc(showroomScenes.id));
  if (!scenes.length) return [];
  const tags = await db.select({ id: showroomTags.id, sceneId: showroomTags.sceneId, x: showroomTags.x, y: showroomTags.y, productId: products.id, name: products.name, slug: products.slug, priceKobo: products.priceKobo, category: categories.name, categorySlug: categories.slug })
    .from(showroomTags).innerJoin(products, eq(showroomTags.productId, products.id)).innerJoin(categories, eq(products.categoryId, categories.id))
    .where(and(inArray(showroomTags.sceneId, scenes.map((s) => s.id)), publicOnly ? and(eq(products.status, "published"), eq(categories.visible, true)) : undefined))
    .orderBy(asc(showroomTags.id));
  return scenes.map((s) => ({ ...s, tags: tags.filter((t) => t.sceneId === s.id) })).filter((s) => !publicOnly || s.tags.length);
}
