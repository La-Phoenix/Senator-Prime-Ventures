import { migrate } from "drizzle-orm/postgres-js/migrator";
import { closeDb, getDb } from "../src/lib/db";

try { process.loadEnvFile(); } catch { /* no .env: rely on the real environment */ }
migrate(getDb(), { migrationsFolder: "drizzle" }).then(closeDb).then(() => console.log("Migrations applied."));
