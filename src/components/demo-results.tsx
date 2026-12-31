"use client";

import { useState } from "react";
import { moveQuote, type SavedProblem } from "@/lib/problems";
import type { Review } from "@/lib/reviews";
import { Results } from "./results";

type Demo = { reviews: Review[]; problems: SavedProblem[]; ungrouped: number[]; removedQuotes: number };

// The demo keeps moves in the browser only. Refreshing the page starts it again.
export function DemoResults({ demo }: { demo: Demo }) {
  const [problems, setProblems] = useState(demo.problems);
  const grouped = new Set(problems.flatMap((p) => p.quotes.map((q) => q.review)));
  const changed = problems !== demo.problems;

  return (
    <Results
      heading={
        <>
          <h1 className="text-3xl sm:text-4xl">TiffinBox demo</h1>
          <p className="mt-3 text-ash">
            TiffinBox is a made-up food delivery company with {demo.reviews.length} made-up reviews. This is a saved AI result, and your changes here aren&apos;t kept.
          </p>
        </>
      }
      reviews={demo.reviews} problems={problems} removedQuotes={demo.removedQuotes}
      ungrouped={demo.ungrouped.filter((n) => !grouped.has(n))}
      onMove={async (number, problemId) => {
        const review = demo.reviews.find((r) => r.number === number);
        if (review) setProblems(moveQuote(problems, review, problemId));
        return null;
      }}
    >
      {changed ? (
        <>
          Moved. With an account, this becomes a test for the AI.{" "}
          <button className="cursor-pointer font-semibold underline underline-offset-4" onClick={() => setProblems(demo.problems)}>Start over</button>
        </>
      ) : "Is a review in the wrong place? Try moving it."}
    </Results>
  );
}
