"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

type Props = { projectId: string; review: number; targets: { id: string; title: string }[] };

export function MoveReview({ projectId, review, targets }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [refreshing, startRefresh] = useTransition();
  const busy = saving || refreshing;

  async function move() {
    setSaving(true);
    setError("");
    const response = await fetch(`/api/projects/${projectId}/move`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ review, problemId: target }),
    }).catch(() => null);
    setSaving(false);
    if (response?.ok) startRefresh(() => router.refresh());
    else setError((await response?.json().catch(() => null))?.error ?? "It wasn't moved. Please try again.");
  }

  if (targets.length === 0) return null;
  if (!open) {
    return (
      <button className="cursor-pointer text-sm font-semibold text-ink underline" onClick={() => setOpen(true)} aria-label={`Move review ${review}`}>
        Move
      </button>
    );
  }
  return (
    <span className="flex flex-wrap items-center gap-3 text-sm text-ink">
      <select
        aria-label={`New group for review ${review}`} value={target} disabled={busy} onChange={(e) => setTarget(e.target.value)}
        className="max-w-full rounded border border-line bg-white px-2 py-1.5"
      >
        <option value="" disabled>Choose the right group</option>
        {targets.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
      </select>
      <button className="cursor-pointer rounded bg-ink px-3 py-1.5 font-semibold text-white disabled:opacity-60" onClick={move} disabled={!target || busy}>
        {busy ? "Moving…" : "Move"}
      </button>
      <button className="cursor-pointer font-semibold underline" onClick={() => setOpen(false)} disabled={busy}>Cancel</button>
      {error && <span role="alert" className="font-medium text-red-800">{error}</span>}
    </span>
  );
}
