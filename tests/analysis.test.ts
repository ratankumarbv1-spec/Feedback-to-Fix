import { expect, test } from "vitest";
import demo from "../src/data/demo.json";
import { issueText } from "../src/lib/issue.ts";
import { buildAnalysis, type AiReply } from "../src/lib/problems.ts";
import { parseCsv, toReviews } from "../src/lib/reviews.ts";

const reviews = toReviews([
  "Paid twice and the order still failed. Fix this!",
  "Food came 50 minutes late.",
  "Late every Friday.",
]);

const problem = (title: string, quotes: AiReply["problems"][number]["quotes"]) =>
  ({ title, summary: "A summary.", kind: "complaint", severity: "high", quotes }) as const;

test("1. a quote that is not in the original review is removed", () => {
  const result = buildAnalysis({
    problems: [
      problem("Payment fails", [
        { review: 1, quote: "Paid twice and the order still failed" }, // real
        { review: 2, quote: "The app deleted my account" }, // invented
      ]),
      problem("Late delivery", [{ review: 3, quote: "Food came 50 minutes late" }]), // real words, wrong review
    ],
  }, reviews);

  expect(result.problems).toHaveLength(1);
  expect(result.problems[0].quotes).toEqual([{ review: 1, text: "Paid twice and the order still failed" }]);
  expect(result.removedQuotes).toHaveLength(2);
  expect(result.ungrouped).toEqual([2, 3]);
});

test("2. mention counts match the number of different reviews", () => {
  const result = buildAnalysis({
    problems: [
      problem("Payment fails", [{ review: 1, quote: "Paid twice" }]),
      problem("Late delivery", [
        { review: 2, quote: "50 minutes late" },
        { review: 2, quote: "Food came" }, // same review again, so it must not count twice
        { review: 3, quote: "Late every Friday" },
      ]),
    ],
  }, reviews);

  // Same severity, so the problem with more mentions comes first.
  expect(result.problems.map((p) => [p.title, p.mentions])).toEqual([["Late delivery", 2], ["Payment fails", 1]]);
});

test("3. an empty or broken CSV returns a clear error", () => {
  expect(() => parseCsv("")).toThrow("Add at least one review to start.");
  expect(() => parseCsv("number,review\n")).toThrow("Add at least one review to start.");
  expect(() => parseCsv("name,city\nAsha,Pune")).toThrow("Upload a CSV with a review column.");
  expect(() => parseCsv('number,review\n1,"never closed')).toThrow("We couldn't read that file.");

  // A good file still works, including commas, quotes and line breaks inside a review.
  expect(parseCsv('number,review\r\n1,"Late, cold and ""stale""\nagain"\r\n')).toEqual([
    { number: 1, text: 'Late, cold and "stale" again' },
  ]);
});

test("7. a copied issue has the facts, and review text can't add links or @mentions", () => {
  const [found] = buildAnalysis({
    problems: [problem("Late delivery", [{ review: 1, quote: "Late again @support, see [this](https://bad.example)" }])],
  }, toReviews(["Late again @support, see [this](https://bad.example)"])).problems;
  const text = issueText(found);

  expect(text).toContain("## Late delivery");
  expect(text).toContain("**Priority:** High, from 1 review");
  expect(text).toContain("(review 1)");
  expect(text).not.toContain("@support");
  expect(text).not.toContain("[this](");
  expect(text).not.toContain("https://");
});

test("8. every quote in the demo is real", () => {
  for (const { mentions, quotes } of demo.problems) {
    expect(mentions).toBe(quotes.length);
    for (const q of quotes) expect(demo.reviews.find((r) => r.number === q.review)?.text).toContain(q.text);
  }
});
