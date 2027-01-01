import { eq } from "drizzle-orm";
import { getDb } from "./db";
import { deliveryZones } from "./schema";

export async function addZone(name: string, feeKobo: number) { return (await getDb().insert(deliveryZones).values({ name, feeKobo }).onConflictDoNothing().returning()).length > 0; }
export async function updateZone(id: number, patch: Partial<typeof deliveryZones.$inferInsert>) {
  try { await getDb().update(deliveryZones).set(patch).where(eq(deliveryZones.id, id)); return true; } catch { return false; }
}
export const deleteZone = (id: number) => getDb().delete(deliveryZones).where(eq(deliveryZones.id, id));
