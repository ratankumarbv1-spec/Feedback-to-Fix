import { z } from "zod";
import type { Review } from "./reviews.ts";

// The format we accept from the AI. Anything else is treated as a bad reply.
export const aiReplySchema = z.object({
  problems: z.array(z.object({
    title: z.string().trim().min(1).max(120),
    summary: z.string().trim().min(1).max(500),
    kind: z.enum(["complaint", "request", "praise"]),
    severity: z.enum(["high", "medium", "low"]),
    quotes: z.array(z.object({ review: z.number().int(), quote: z.string() })),
  })).min(1),
});

export type AiReply = z.infer<typeof aiReplySchema>;
export type Quote = { review: number; text: string };
export type Problem = Omit<AiReply["problems"][number], "quotes"> & { mentions: number; quotes: Quote[] };
export type SavedProblem = Problem & { id: string };
export type Analysis = {
  problems: Problem[];
  removedQuotes: Quote[]; // the AI used these words, but they are not in the review it named
  ungrouped: number[]; // reviews that ended up in no problem
};

const SEVERITY = { high: 0, medium: 1, low: 2 };

// Turns the AI's reply into results we can trust. The AI's word is never taken for quotes or counts.
export function buildAnalysis(reply: AiReply, reviews: Review[]): Analysis {
  const textOf = new Map(reviews.map((r) => [r.number, r.text]));
  const used = new Set<number>();
  const removedQuotes: Quote[] = [];
  const problems: Problem[] = [];

  for (const { quotes, ...details } of reply.problems) {
    const real: Quote[] = [];
    for (const { review, quote } of quotes) {
      const exact = findQuote(quote, textOf.get(review) ?? "");
      if (!exact) removedQuotes.push({ review, text: quote });
      else if (!used.has(review)) { // each review counts once, under one problem
        used.add(review);
        real.push({ review, text: exact });
      }
    }
    if (real.length > 0) {
      real.sort((a, b) => a.review - b.review);
      problems.push({ ...details, quotes: real, mentions: countMentions(real) });
    }
  }

  return {
    problems: rankProblems(problems),
    removedQuotes,
    ungrouped: reviews.map((r) => r.number).filter((n) => !used.has(n)),
  };
}

// Mentions = the number of different reviews behind a problem.
export function countMentions(quotes: Quote[]): number {
  return new Set(quotes.map((q) => q.review)).size;
}

// Most urgent first, then most mentioned. Praise goes last, because there is nothing to fix.
export function rankProblems<T extends Problem>(problems: T[]): T[] {
  return [...problems].sort((a, b) =>
    Number(a.kind === "praise") - Number(b.kind === "praise") ||
    SEVERITY[a.severity] - SEVERITY[b.severity] ||
    b.mentions - a.mentions);
}

// Ranks a project's problems. Groups emptied by corrections go last, but stay available
// in case the user changes their mind.
export function orderProblems<T extends Problem>(problems: T[]): T[] {
  const ranked = rankProblems(problems);
  return [...ranked.filter((p) => p.mentions > 0), ...ranked.filter((p) => p.mentions === 0)];
}

// Moves a review between problems without a database. The demo uses this.
export function moveQuote(problems: SavedProblem[], review: Review, toId: string): SavedProblem[] {
  const quote = problems.flatMap((p) => p.quotes).find((q) => q.review === review.number) ?? { review: review.number, text: review.text };
  return orderProblems(problems.map((p) => {
    const others = p.quotes.filter((q) => q.review !== review.number);
    const quotes = p.id === toId ? [...others, quote].sort((a, b) => a.review - b.review) : others;
    return { ...p, quotes, mentions: countMentions(quotes) };
  }));
}

// Looks for the quote word for word and returns the review's own text, or null if it isn't there.
// Only curly quote marks, spacing and capital letters may differ.
export function findQuote(quote: string, review: string): string | null {
  const wanted = simplify(quote.replace(/\s+/g, " ").trim().replace(/^["“”]+|["“”]+$/g, ""));
  if (!wanted) return null;
  const text = simplify(review);
  const isWordChar = (c: string | undefined) => c !== undefined && /[\p{L}\p{N}]/u.test(c);

  for (let at = text.indexOf(wanted); at !== -1; at = text.indexOf(wanted, at + 1)) {
    const end = at + wanted.length;
    const cutsWord =
      (isWordChar(text[at - 1]) && isWordChar(text[at])) ||
      (isWordChar(text[end - 1]) && isWordChar(text[end]));
    if (!cutsWord) return review.slice(at, end);
  }
  return null;
}

// Swaps characters one for one, so positions still line up with the original text.
function simplify(text: string): string {
  const straight = text.replace(/[‘’]/g, "'").replace(/[“”]/g, '"');
  const lower = straight.toLowerCase();
  return lower.length === straight.length ? lower : straight;
}
