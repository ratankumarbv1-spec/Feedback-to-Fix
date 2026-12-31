// "npm run eval" scores the AI on the 24 food delivery reviews, which we use to improve the prompt.
// "npm run eval:gym" scores it on 20 gym reviews. Never tune the prompt on these: they are the fair check.
// "npm run eval -- grocery" scores any other pair of files in sample-data, such as grocery-reviews.csv.
// Each run uses one AI request (two if the first reply is unusable).
import { existsSync, readFileSync } from "node:fs";
import { analyseFeedback } from "../src/lib/analyse.ts";
import { MODEL } from "../src/lib/gemini.ts";
import { parseCsv } from "../src/lib/reviews.ts";
import { scoreGroups } from "../src/lib/score.ts";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const set = process.argv[2]; // for example "gym", "grocery", "shopping" or "agency"
const prefix = set ? `${set}-` : "";
const reviews = parseCsv(readFileSync(`sample-data/${prefix}reviews.csv`, "utf8"));
const expected = new Map(readFileSync(`sample-data/${prefix}expected.csv`, "utf8").trim().split(/\r?\n/).slice(1)
  .map((line) => line.split(",")).map(([number, , group]) => [Number(number), group] as const));

try {
  console.log(`Asking ${MODEL} about ${reviews.length} reviews...\n`);
  const started = Date.now();
  const { problems, removedQuotes, ungrouped } = await analyseFeedback(reviews);
  const seconds = ((Date.now() - started) / 1000).toFixed(1);

  console.log("The AI's groups");
  for (const p of problems) {
    console.log(`  ${p.title} [${p.kind}, ${p.severity}] ${p.mentions}: reviews ${p.quotes.map((q) => q.review).join(", ")}`);
  }

  // Titles are made unique, in case the AI used the same one twice.
  const actual = new Map(problems.flatMap((p, i) => p.quotes.map((q) => [q.review, `${i + 1}. ${p.title}`] as const)));
  const score = scoreGroups(expected, actual);

  console.log(`\nSCORE  ${score.matches} / ${score.total} reviews in the right group (${Math.round((100 * score.matches) / score.total)}%)`);
  console.log(`Time   ${seconds} seconds`);
  console.log(`Quotes removed because they weren't real: ${removedQuotes.length}`);
  console.log(`Reviews not grouped: ${ungrouped.join(", ") || "none"}`);

  if (score.wrong.length > 0) {
    console.log("\nMistakes");
    for (const n of score.wrong) {
      console.log(`  Review ${n}: "${reviews[n - 1].text}"\n    Correct: ${expected.get(n)}   AI: ${actual.get(n) ?? "not grouped"}`);
    }
  }
} catch (error) {
  console.error("FAILED ", error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
