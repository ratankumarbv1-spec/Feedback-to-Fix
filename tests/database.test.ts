import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { generateDrizzleJson, generateMigration } from "drizzle-kit/api";
import { beforeAll, expect, test, vi } from "vitest";
import type { Db } from "../src/db/index.ts";
import * as schema from "../src/db/schema.ts";
import { analyseFeedback } from "../src/lib/analyse.ts";
import { analyseProject, createProject, deleteProject, getProject, listProjects } from "../src/lib/projects.ts";
import { toReviews } from "../src/lib/reviews.ts";

let db: Db;

// A real Postgres that lives in memory for this test only. Your Neon database is never touched.
beforeAll(async () => {
  const client = new PGlite();
  const statements = await generateMigration(generateDrizzleJson({}), generateDrizzleJson(schema));
  await client.exec(statements.join("\n"));
  db = drizzle(client, { schema });
  await db.insert(schema.user).values([
    { id: "asha", name: "Asha", email: "asha@example.com" },
    { id: "ben", name: "Ben", email: "ben@example.com" },
  ]);
}, 60_000);

const reviews = toReviews(["Food came 50 minutes late.", "Paid twice."]);
const goodAi = async () => JSON.stringify({
  problems: [{ title: "Late delivery", summary: "Slow.", kind: "complaint", severity: "high", quotes: [{ review: 1, quote: "50 minutes late" }] }],
});

test("4. when the AI fails, the reviews are still saved and can be tried again", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const id = await createProject(db, "asha", "Failing project", reviews);

  const brokenAi = async () => "Sorry, I can't help with that.";
  await expect(analyseProject(db, "asha", id, (r) => analyseFeedback(r, brokenAi))).rejects.toThrow("didn't finish");

  const failed = await getProject(db, "asha", id);
  expect(failed?.status).toBe("failed");
  expect(failed?.lastError).toContain("Your reviews are saved");
  expect(failed?.reviews).toEqual(reviews);

  await analyseProject(db, "asha", id, (r) => analyseFeedback(r, goodAi));
  const fixed = await getProject(db, "asha", id);
  expect(fixed?.status).toBe("analysed");
  expect(fixed?.problems[0]).toMatchObject({ title: "Late delivery", mentions: 1 });
  expect(fixed?.ungrouped).toEqual([2]);
});

test("5. one user cannot see, analyse or delete another user's project", async () => {
  const id = await createProject(db, "asha", "Private project", reviews);
  const askedAi = vi.fn();

  expect(await getProject(db, "ben", id)).toBeNull();
  expect(await listProjects(db, "ben")).toEqual([]);
  await expect(analyseProject(db, "ben", id, askedAi)).rejects.toThrow("Project not found.");
  await expect(deleteProject(db, "ben", id)).rejects.toThrow("Project not found.");
  expect(askedAi).not.toHaveBeenCalled();

  // Asha's project is untouched.
  expect((await getProject(db, "asha", id))?.name).toBe("Private project");
});
