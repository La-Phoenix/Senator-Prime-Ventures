import { closeDb, getDb } from "../src/lib/db";
import { categories, type AttributeField } from "../src/lib/schema";

try { process.loadEnvFile(); } catch { /* no .env */ }

const f = (label: string, type: AttributeField["type"] = "text", options: string[] = []): AttributeField =>
  ({ key: label.toLowerCase().replace(/[^a-z0-9]+/g, "_"), label, type, options, required: false });

/** Starter categories only. The admin can edit or delete all of them. No sample products. */
const starters = [
  { name: "Furniture", slug: "furniture", fields: [f("Material"), f("Colour"), f("Dimensions")] },
  { name: "Appliances", slug: "appliances", fields: [f("Brand"), f("Capacity"), f("Power rating"), f("Warranty")] },
  { name: "Automobiles", slug: "automobiles", sellingMode: "reserve" as const, fields: [f("Make"), f("Model"), f("Year", "number"), f("Mileage (km)", "number"), f("Transmission", "select", ["Automatic", "Manual"])] },
  { name: "Stationery", slug: "stationery", fields: [f("Pack size"), f("Colour")] },
];

async function main() {
  const db = getDb();
  await db.insert(categories).values(starters.map((c, position) => ({ ...c, position }))).onConflictDoNothing();
  await closeDb();
  console.log("Starter categories ready.");
}
main();
