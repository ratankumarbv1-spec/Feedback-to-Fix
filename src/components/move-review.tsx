"use client";

import { useState } from "react";

// Returns an error message, or null if the move worked.
export type OnMove = (review: number, problemId: string) => Promise<string | null>;

type Props = { onMove: OnMove; review: number; targets: { id: string; title: string }[] };

export function MoveReview({ onMove, review, targets }: Props) {
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function move() {
    setBusy(true);
    setError("");
    const problem = await onMove(review, target);
    if (problem) {
      setError(problem);
      setBusy(false);
    }
    // If it worked, this review leaves the list, and this control goes with it.
  }

  if (targets.length === 0) return null;
  if (!open) {
    return (
      <button className="cursor-pointer font-semibold text-night underline underline-offset-4" onClick={() => setOpen(true)} aria-label={`Move review ${review}`}>
        Move
      </button>
    );
  }
  return (
    <span className="flex flex-wrap items-center gap-3 text-night">
      <select
        aria-label={`New group for review ${review}`} value={target} disabled={busy} onChange={(e) => setTarget(e.target.value)}
        className="max-w-full rounded-[3px] border border-night/40 bg-white px-2 py-2"
      >
        <option value="" disabled>Choose the right group</option>
        {targets.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
      </select>
      <button className="cursor-pointer rounded-[3px] bg-night px-4 py-2 font-semibold text-white disabled:opacity-60" onClick={move} disabled={!target || busy}>
        {busy ? "Moving…" : "Move"}
      </button>
      <button className="cursor-pointer font-semibold underline underline-offset-4" onClick={() => setOpen(false)} disabled={busy}>Cancel</button>
      {error && <span role="alert" className="font-medium text-signal">{error}</span>}
    </span>
  );
}
