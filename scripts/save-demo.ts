// "npm run demo:save" analyses the sample reviews once and saves the AI's result for the no-login demo.
// The demo then shows that saved file, so visitors never use the AI. Uses one AI request.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { analyseFeedback } from "../src/lib/analyse.ts";
import { parseCsv } from "../src/lib/reviews.ts";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

try {
  const reviews = parseCsv(readFileSync("sample-data/reviews.csv", "utf8"));
  const { problems, ungrouped, removedQuotes } = await analyseFeedback(reviews);
  const demo = {
    reviews,
    problems: problems.map((p, i) => ({ id: `demo-${i + 1}`, ...p })),
    ungrouped,
    removedQuotes: removedQuotes.length,
  };
  writeFileSync("src/data/demo.json", JSON.stringify(demo, null, 2) + "\n");
  console.log("Saved the demo:");
  for (const p of problems) console.log(`  ${p.title} [${p.severity}] ${p.mentions}`);
} catch (error) {
  console.error("FAILED  The old demo was kept.", error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
