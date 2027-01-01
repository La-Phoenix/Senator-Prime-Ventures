import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export type Db = PostgresJsDatabase<typeof schema>;
const g = globalThis as unknown as { __spv?: { url: string; client: postgres.Sql; db: Db } };

/** One pool per process. DATABASE_URL is read lazily so tests can point elsewhere. */
export function getDb(): Db {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env.");
  if (!g.__spv || g.__spv.url !== url) {
    const client = postgres(url, { max: 5, prepare: false, onnotice: () => {} });
    g.__spv = { url, client, db: drizzle(client, { schema }) };
  }
  return g.__spv.db;
}
export async function closeDb() { await g.__spv?.client.end(); g.__spv = undefined; }
