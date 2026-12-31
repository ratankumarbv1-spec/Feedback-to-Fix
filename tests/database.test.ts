import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { generateDrizzleJson, generateMigration } from "drizzle-kit/api";
import { beforeAll, expect, test, vi } from "vitest";
import type { Db } from "../src/db/index.ts";
import * as schema from "../src/db/schema.ts";
import { analyseFeedback } from "../src/lib/analyse.ts";
import { analyseProject, createProject, deleteProject, getProject, listProjects, moveReview, renameProject, retestProject } from "../src/lib/projects.ts";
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

test("5. one user cannot see, change or delete another user's project", async () => {
  const id = await createProject(db, "asha", "Private project", reviews);
  const askedAi = vi.fn();

  expect(await getProject(db, "ben", id)).toBeNull();
  expect(await listProjects(db, "ben")).toEqual([]);
  await expect(analyseProject(db, "ben", id, askedAi)).rejects.toThrow("Project not found.");
  await expect(deleteProject(db, "ben", id)).rejects.toThrow("Project not found.");
  await expect(renameProject(db, "ben", id, "Taken over")).rejects.toThrow("Project not found.");
  await expect(moveReview(db, "ben", id, 1, crypto.randomUUID())).rejects.toThrow("Project not found.");
  await expect(retestProject(db, "ben", id, askedAi)).rejects.toThrow("Project not found.");
  expect(askedAi).not.toHaveBeenCalled();

  // Asha's project is untouched.
  expect((await getProject(db, "asha", id))?.name).toBe("Private project");
});

test("6. a correction moves the review, updates the counts, and is used to score the AI", async () => {
  const id = await createProject(db, "asha", "Corrections", toReviews(["Food came late.", "Paid twice.", "Card page froze."]));
  // The AI wrongly puts review 2 under late delivery.
  const mistakenAi = async () => JSON.stringify({
    problems: [
      { title: "Late delivery", summary: "Slow.", kind: "complaint", severity: "high", quotes: [{ review: 1, quote: "Food came late" }, { review: 2, quote: "Paid twice" }] },
      { title: "Payment fails", summary: "Errors.", kind: "complaint", severity: "high", quotes: [{ review: 3, quote: "Card page froze" }] },
    ],
  });
  await analyseProject(db, "asha", id, (r) => analyseFeedback(r, mistakenAi));
  const find = async (title: string) => (await getProject(db, "asha", id))!.problems.find((p) => p.title === title)!;

  await moveReview(db, "asha", id, 2, (await find("Payment fails")).id);
  expect((await find("Late delivery")).mentions).toBe(1);
  expect((await find("Payment fails")).mentions).toBe(2);
  expect((await getProject(db, "asha", id))!.corrections).toMatchObject([{ review: 2, from: "Late delivery", correct: "Payment fails" }]);

  // First the AI repeats its mistake, then it agrees with the user.
  expect(await retestProject(db, "asha", id, async () => new Map([[2, "Late delivery"]]))).toBe(0);
  expect(await retestProject(db, "asha", id, async () => new Map([[2, "Payment fails"]]))).toBe(100);
  expect(await getProject(db, "asha", id)).toMatchObject({ lastScore: 100, previousScore: 0 });

  // Moving it back means the AI was right all along, so the correction goes away.
  await moveReview(db, "asha", id, 2, (await find("Late delivery")).id);
  expect((await getProject(db, "asha", id))!.corrections).toEqual([]);
});

test("9. a project can be renamed, but not to an empty or very long name", async () => {
  const id = await createProject(db, "asha", "Old name", reviews);

  await renameProject(db, "asha", id, "  TiffinBox   January ");
  expect((await getProject(db, "asha", id))?.name).toBe("TiffinBox January");

  await expect(renameProject(db, "asha", id, "   ")).rejects.toThrow("Give your project a name.");
  await expect(renameProject(db, "asha", id, "x".repeat(81))).rejects.toThrow("under 80 characters");
  expect((await getProject(db, "asha", id))?.name).toBe("TiffinBox January");
});
