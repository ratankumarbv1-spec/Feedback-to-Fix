// Run "npm run check" to see whether your settings and database are ready.
import { existsSync } from "node:fs";
import pg from "pg";

const good = (m) => console.log("  OK    " + m);
const bad = (m) => { console.log("  FIX   " + m); process.exitCode = 1; };

if (!existsSync(".env.local")) {
  bad(existsSync(".env.local.txt")
    ? "Your file is named .env.local.txt. Run: ren .env.local.txt .env.local"
    : ".env.local is missing. Run: copy .env.example .env.local");
} else {
  process.loadEnvFile(".env.local");
  good(".env.local found");
  for (const key of ["DATABASE_URL", "DATABASE_URL_UNPOOLED"]) {
    const value = process.env[key];
    if (!value) bad(`${key} is empty`);
    else if (!/^postgres(ql)?:\/\//.test(value)) bad(`${key} should start with postgresql://`);
    else good(`${key} is set`);
  }
  if (process.env.GEMINI_API_KEY) good("GEMINI_API_KEY is set (not tested yet)");
  else bad("GEMINI_API_KEY is empty");

  if (/^postgres(ql)?:\/\//.test(process.env.DATABASE_URL ?? "")) {
    const client = new pg.Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 15000 });
    try {
      await client.connect();
      good("Connected to the database");
      const { rows } = await client.query(
        "select count(*)::int as n from information_schema.tables where table_schema = 'public' and table_name = any($1)",
        [["user", "session", "account", "verification", "projects", "reviews", "problems", "quotes", "corrections"]],
      );
      if (rows[0].n === 9) good("All 9 tables exist");
      else bad(`${rows[0].n} of 9 tables exist. Run: npm run db:push`);
    } catch (error) {
      bad(`Could not use the database (${error.code ?? error.message})`);
    } finally {
      await client.end().catch(() => {});
    }
  }
}
