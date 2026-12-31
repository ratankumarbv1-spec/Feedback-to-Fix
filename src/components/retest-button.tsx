"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { button, ErrorNote } from "./ui";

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
      <button className={button.red} onClick={retest} disabled={busy}>
        {busy ? "Testing the AI…" : "Re-test the AI"}
      </button>
      {error && <div className="mt-4"><ErrorNote>{error}</ErrorNote></div>}
    </div>
  );
}
