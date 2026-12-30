"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function AnalyseButton({ projectId, error }: { projectId: string; error: string | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [offline, setOffline] = useState(false);

  async function analyse() {
    setBusy(true);
    setOffline(false);
    try {
      await fetch(`/api/projects/${projectId}/analyse`, { method: "POST" });
      router.refresh(); // shows the results, or the saved reason it failed
    } catch {
      setOffline(true);
    } finally {
      setBusy(false);
    }
  }

  const message = offline ? "We couldn't reach the app. Check your connection and try again." : error;
  return (
    <div className="mt-6 rounded-xl border border-line bg-white p-6">
      {message && !busy
        ? <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 font-medium text-red-800">{message}</p>
        : <p role="status" className="mb-4 text-muted">{busy ? "This usually takes a few seconds, but can take up to 90." : "These reviews are saved but not analysed yet."}</p>}
      <button onClick={analyse} disabled={busy} className="cursor-pointer rounded-lg bg-ink px-5 py-3 font-semibold text-white disabled:opacity-60">
        {busy ? "Reading your reviews…" : message ? "Try again" : "Analyse feedback"}
      </button>
    </div>
  );
}

export function DeleteButton({ projectId }: { projectId: string }) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "asking" | "deleting" | "failed">("idle");

  async function remove() {
    setState("deleting");
    const response = await fetch(`/api/projects/${projectId}`, { method: "DELETE" }).catch(() => null);
    if (response?.ok) {
      router.push("/projects");
      router.refresh();
    } else setState("failed");
  }

  if (state === "idle") {
    return <button className="cursor-pointer font-semibold underline" onClick={() => setState("asking")}>Delete project</button>;
  }
  return (
    <div className="flex flex-wrap items-center gap-4">
      <span role="status">{state === "failed" ? "It wasn't deleted. Try again?" : "Delete it and its reviews for good?"}</span>
      <button className="cursor-pointer font-semibold text-red-800 underline" onClick={remove} disabled={state === "deleting"}>
        {state === "deleting" ? "Deleting…" : "Yes, delete"}
      </button>
      <button className="cursor-pointer font-semibold underline" onClick={() => setState("idle")} disabled={state === "deleting"}>Keep it</button>
    </div>
  );
}
