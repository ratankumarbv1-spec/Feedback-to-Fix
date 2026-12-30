"use client";

import { useState } from "react";
import type { Analysis, Problem } from "@/lib/problems";
import type { Review } from "@/lib/reviews";

const severityColour = { high: "bg-red-700", medium: "bg-amber-700", low: "bg-blue-700" };

function Chip({ problem }: { problem: Problem }) {
  const praise = problem.kind === "praise";
  return (
    <span className={`rounded px-2 py-0.5 text-sm font-bold text-white capitalize ${praise ? "bg-green-700" : severityColour[problem.severity]}`}>
      {praise ? "Praise" : problem.severity}
    </span>
  );
}

const mentions = (n: number) => `${n} ${n === 1 ? "mention" : "mentions"}`;

export function Results({ reviews, analysis, onBack }: { reviews: Review[]; analysis: Analysis; onBack: () => void }) {
  const [selected, setSelected] = useState(0);
  const problem = analysis.problems[selected];
  const textOf = (n: number) => reviews.find((r) => r.number === n)?.text ?? "";
  const { removedQuotes, ungrouped } = analysis;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight">What to fix first</h1>
        <button className="font-semibold underline" onClick={onBack}>Back to feedback</button>
      </div>
      <p className="mt-2 text-muted">
        {reviews.length} {reviews.length === 1 ? "review" : "reviews"} read. Every quote below was found in the original review.
        {removedQuotes.length > 0 && ` ${removedQuotes.length} removed because the words didn't match.`}
      </p>

      <div className="mt-6 grid overflow-hidden rounded-xl border border-line bg-white md:grid-cols-[20rem_1fr]">
        <ul className="divide-y divide-line border-b border-line md:border-r md:border-b-0">
          {analysis.problems.map((p, i) => (
            <li key={i}>
              <button
                onClick={() => setSelected(i)} aria-current={i === selected}
                className={`w-full px-5 py-4 text-left ${i === selected ? "bg-marker/30" : "hover:bg-page/40"}`}
              >
                <span className="block font-semibold">{p.title}</span>
                <span className="mt-2 flex items-center gap-3 text-muted"><Chip problem={p} />{mentions(p.mentions)}</span>
              </button>
            </li>
          ))}
        </ul>

        <section className="p-6">
          <h2 className="text-2xl font-bold tracking-tight">{problem.title}</h2>
          <p className="mt-1 text-muted">{problem.summary}</p>
          <ul className="mt-5 grid gap-3">
            {problem.quotes.map((q) => {
              const text = textOf(q.review);
              const at = text.indexOf(q.text);
              return (
                <li key={q.review} className="rounded-lg border border-line px-4 py-3">
                  {text.slice(0, at)}<mark className="bg-marker">{q.text}</mark>{text.slice(at + q.text.length)}
                  <span className="mt-1 block text-sm text-muted">Review {q.review}</span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      {ungrouped.length > 0 && (
        <section className="mt-6 rounded-xl border border-line bg-white p-6">
          <h2 className="font-semibold">Not grouped ({ungrouped.length})</h2>
          <p className="mt-1 text-muted">The AI skipped these or misquoted them, so please read them yourself.</p>
          <ul className="mt-3 grid gap-2">
            {ungrouped.map((n) => <li key={n}><span className="text-muted">Review {n}:</span> {textOf(n)}</li>)}
          </ul>
        </section>
      )}
    </>
  );
}
