import { execSync } from "node:child_process";
import postgres from "postgres";

const url = process.env.DATABASE_URL!;
if (!url.endsWith("/spv_test")) throw new Error("Refusing to reset a database that is not spv_test.");
const sql = postgres(url, { onnotice: () => {} });
(async () => {
  await sql`drop schema if exists public cascade`; await sql`drop schema if exists drizzle cascade`; await sql`create schema public`;
  await sql.end();
  execSync("tsx scripts/migrate.ts && tsx scripts/seed.ts", { stdio: "inherit" });
})();
