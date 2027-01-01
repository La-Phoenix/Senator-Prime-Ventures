/** Sample products and showroom scenes for trying the store locally. Never run against production. */
import { readFileSync } from "node:fs";
import { count, eq } from "drizzle-orm";
import { closeDb, getDb } from "../src/lib/db";
import { saveProduct } from "../src/lib/catalog";
import { categories, products } from "../src/lib/schema";
import { addZone } from "../src/lib/zones";
import { addScene, placeTag } from "../src/lib/showroom";
import { saveLocal } from "../src/lib/storage";

try { process.loadEnvFile(); } catch { /* no .env */ }

const SAMPLES = [
  ["furniture", "Accent armchair (sample)", "185000", "chair"], ["furniture", "Emerald velvet sofa (sample)", "540000", "sofa"], ["furniture", "Six-seat dining set (sample)", "620000", "dining"],
  ["appliances", "Front-load washer (sample)", "415000", "washer"], ["appliances", "55-inch television (sample)", "520000", "tv"],
  ["automobiles", "Executive saloon (sample)", "18500000", "car"], ["stationery", "Ruled notebook (sample)", "6500", "notebook"],
] as const;
const SCENES = [["Lounge", "Accent armchair (sample)", 47, 68], ["Laundry", "Front-load washer (sample)", 39, 56], ["Study", "Ruled notebook (sample)", 48, 48], ["Driveway", "Executive saloon (sample)", 50, 57]] as const;

async function main() {
  if (process.env.NODE_ENV === "production" || !/localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL ?? "")) throw new Error("Sample data is for a local database only.");
  const db = getDb();
  for (const [name, naira] of [["Lagos (sample)", 7500], ["Ogun (sample)", 6000]] as const) await addZone(name, naira * 100);
  const [{ total }] = await db.select({ total: count() }).from(products);
  if (total) { console.log("Products already exist; no samples added."); return closeDb(); }
  const images = new Map<string, { id: number; url: string }>();
  for (const [slug, name, price, file] of SAMPLES) {
    const [category] = await db.select().from(categories).where(eq(categories.slug, slug));
    if (!category) continue;
    const url = await saveLocal(readFileSync(`design/photos/${file}.jpg`), "jpg");
    const result = await saveProduct({ categoryId: category.id, name, description: "Sample product for testing. Replace it with real stock.", price, quantity: 1, condition: "new", attributes: {}, images: [url], video: null, publish: true });
    if (!result.ok) throw new Error(result.error);
    images.set(name, { id: result.id, url });
  }
  for (const [scene, name, x, y] of SCENES) {
    const item = images.get(name);
    if (!item) continue;
    const added = await addScene(scene, item.url);
    if (added.ok) await placeTag({ sceneId: added.id, productId: item.id, x, y });
  }
  console.log("Sample products and showroom added.");
  await closeDb();
}
main();
