"use client";

import { useRef, useState } from "react";
import type { Problem, Quote, SavedProblem } from "@/lib/problems";
import type { Review } from "@/lib/reviews";
import { CopyIssue } from "./copy-issue";
import { MoveReview, type OnMove } from "./move-review";
import { Ticks } from "./ticks";
import { Split } from "./ui";

const SEVERITY = { high: "High", medium: "Medium", low: "Low" };

function describe(problem: Problem) {
  const label = problem.kind === "praise" ? "Praise" : SEVERITY[problem.severity];
  return `${label}, ${problem.mentions} ${problem.mentions === 1 ? "mention" : "mentions"}`;
}

// The review, with the quoted words marked. If nearly all of it is quoted, marking adds nothing.
function QuotedReview({ text, quote }: { text: string; quote: Quote }) {
  const at = text.indexOf(quote.text);
  if (at === -1 || text.length - quote.text.length <= 2) return <>{text}</>;
  return (
    <span className="text-slate">
      {text.slice(0, at)}<mark className="bg-silver box-decoration-clone px-1 py-0.5 text-night">{quote.text}</mark>{text.slice(at + quote.text.length)}
    </span>
  );
}

type Props = {
  reviews: Review[];
  problems: SavedProblem[];
  ungrouped: number[];
  removedQuotes: number;
  onMove: OnMove;
  heading: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode; // what to say about corrections
};

export function Results({ reviews, problems, ungrouped, removedQuotes, onMove, heading, footer, children }: Props) {
  const [selected, setSelected] = useState(problems[0].id);
  const [leaving, setLeaving] = useState<number | null>(null);
  const [shown, setShown] = useState(problems);
  const sheet = useRef<HTMLElement>(null);

  // New results have arrived, so nothing is on its way out any more.
  if (shown !== problems) {
    setShown(problems);
    setLeaving(null);
  }

  const problem = problems.find((p) => p.id === selected) ?? problems[0];
  const textOf = (n: number) => reviews.find((r) => r.number === n)?.text ?? "";

  // Slides the review away first, then moves it. If the move fails, it slides back.
  const move: OnMove = async (review, problemId) => {
    setLeaving(review);
    await new Promise((resolve) => setTimeout(resolve, 260));
    const error = await onMove(review, problemId);
    if (error) setLeaving(null);
    return error;
  };
  const slide = (n: number) => `transition duration-300 ease-in ${leaving === n ? "-translate-x-8 opacity-0" : ""}`;

  function choose(id: string) {
    setSelected(id);
    // On small screens the reviews are below the list, so bring them into view.
    if (sheet.current && innerWidth < 1024) sheet.current.scrollIntoView({ behavior: "smooth" });
  }

  const panel = (
    <>
      {heading}
      <ul className="mt-8">
        {problems.map((p) => {
          const active = p === problem;
          const urgent = p.kind !== "praise" && p.severity === "high";
          return (
            <li key={p.id} className="border-t border-seam">
              <button
                onClick={() => choose(p.id)} aria-current={active}
                className={`-mx-5 block w-[calc(100%+2.5rem)] cursor-pointer px-5 py-3.5 text-left transition-colors sm:-mx-10 sm:w-[calc(100%+5rem)] sm:px-10 lg:-mr-8 lg:w-[calc(100%+4.5rem)] lg:pr-8 ${active ? "bg-silver text-night" : "hover:bg-white/[0.03]"}`}
              >
                <span className="block text-[1.0625rem] font-medium">{p.title}</span>
                <span className={`mt-1.5 flex items-center gap-3 text-[0.9375rem] ${active ? "text-slate" : "text-ash"}`}>
                  {p.mentions > 0 && <Ticks count={p.mentions} urgent={urgent} onSilver={active} />}{describe(p)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {footer && <div className="mt-8 border-t border-seam pt-6">{footer}</div>}
    </>
  );

  return (
    <Split panel={panel} sheetRef={sheet}>
      <div className="flex flex-wrap items-start justify-between gap-5">
        <h2 className="min-w-0 text-3xl sm:text-4xl">{problem.title}</h2>
        {problem.kind !== "praise" && problem.mentions > 0 && <CopyIssue key={problem.id} problem={problem} />}
      </div>
      <p className="mt-3 max-w-[42rem] text-slate">{problem.summary}</p>

      {problem.quotes.length === 0 && <p className="mt-6">You moved every review out of this group.</p>}
      <ul className="mt-6 grid gap-2">
        {problem.quotes.map((q) => (
          <li key={q.review} className={`flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-[2px] bg-white px-5 py-3 ${slide(q.review)}`}>
            <span className="min-w-0 break-words"><QuotedReview text={textOf(q.review)} quote={q} /></span>
            <span className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[0.9375rem] text-slate">
              Review {q.review}
              <MoveReview onMove={move} review={q.review} targets={problems.filter((p) => p !== problem)} />
            </span>
          </li>
        ))}
      </ul>

      {ungrouped.length > 0 && (
        <section className="mt-10">
          <h2 className="text-2xl">Not grouped</h2>
          <p className="mt-2 text-slate">The AI skipped these or misquoted them, so please read them yourself.</p>
          <ul className="mt-5 grid gap-2.5">
            {ungrouped.map((n) => (
              <li key={n} className={`flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-[2px] border border-night/25 px-5 py-3 ${slide(n)}`}>
                <span className="min-w-0 break-words">{textOf(n)}</span>
                <span className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[0.9375rem] text-slate">Review {n}<MoveReview onMove={move} review={n} targets={problems} /></span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-8 grid gap-1.5 border-t border-night/20 pt-6 text-slate">
        <p className="text-night">{children}</p>
        <p>
          Every quote was found in the original review.
          {removedQuotes > 0 && ` ${removedQuotes} removed because the words didn't match.`}
        </p>
      </div>
    </Split>
  );
}
