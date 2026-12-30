import { drizzle } from "drizzle-orm/node-postgres";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { Pool } from "pg";
import * as schema from "./schema";

// Works with the real database and with the temporary one used in tests.
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

let db: Db | undefined;

// Connects the first time it is needed, so the app can build without a database.
export function getDb(): Db {
  if (!db) {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
    const pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 5,
      connectionTimeoutMillis: 10_000,
    });
    // Neon closes idle connections when it sleeps. Without this, that would crash the app.
    pool.on("error", () => {});
    db = drizzle(pool, { schema });
  }
  return db;
}
