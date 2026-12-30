"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

export function RetestButton({ projectId }: { projectId: string }) {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const [refreshing, startRefresh] = useTransition();
  const busy = asking || refreshing;

  async function retest() {
    setAsking(true);
    setError("");
    const response = await fetch(`/api/projects/${projectId}/retest`, { method: "POST" }).catch(() => null);
    setAsking(false);
    if (response?.ok) startRefresh(() => router.refresh());
    else setError((await response?.json().catch(() => null))?.error ?? "We couldn't reach the app. Please try again.");
  }

  return (
    <div>
      <button className="cursor-pointer rounded-lg bg-ink px-5 py-3 font-semibold text-white disabled:opacity-60" onClick={retest} disabled={busy}>
        {busy ? "Testing the AI…" : "Re-test the AI"}
      </button>
      {error && <p role="alert" className="mt-3 font-medium text-red-800">{error}</p>}
    </div>
  );
}
