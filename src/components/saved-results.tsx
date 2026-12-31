"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { SavedProblem } from "@/lib/problems";
import type { Review } from "@/lib/reviews";
import { Results } from "./results";

type Props = { projectId: string; corrections: number; reviews: Review[]; problems: SavedProblem[]; ungrouped: number[]; removedQuotes: number; heading: React.ReactNode; footer: React.ReactNode };

// Results of a saved project: moves are stored in the database.
export function SavedResults({ projectId, corrections, ...results }: Props) {
  const router = useRouter();

  async function move(review: number, problemId: string) {
    const response = await fetch(`/api/projects/${projectId}/move`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ review, problemId }),
    }).catch(() => null);
    if (!response?.ok) return (await response?.json().catch(() => null))?.error ?? "It wasn't moved. Please try again.";
    router.refresh();
    return null;
  }

  return (
    <Results {...results} onMove={move}>
      {corrections === 0
        ? "Is a review in the wrong place? Move it, and it becomes a test for the AI."
        : <Link href={`/projects/${projectId}/score`} className="font-semibold underline underline-offset-4">
            Test the AI on your {corrections} {corrections === 1 ? "correction" : "corrections"}
          </Link>}
    </Results>
  );
}
