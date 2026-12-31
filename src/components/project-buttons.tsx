"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Reading } from "./reading";
import { button, ErrorNote } from "./ui";

export function AnalysePanel({ projectId, error, count }: { projectId: string; error: string | null; count: number }) {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [refreshing, startRefresh] = useTransition();
  const busy = asking || refreshing;
  const [offline, setOffline] = useState(false);

  async function analyse() {
    setAsking(true);
    setOffline(false);
    try {
      await fetch(`/api/projects/${projectId}/analyse`, { method: "POST" });
      startRefresh(() => router.refresh()); // shows the results, or the saved reason it failed
    } catch {
      setOffline(true);
    } finally {
      setAsking(false);
    }
  }

  if (busy) return <Reading count={count} />;

  const message = offline ? "We couldn't reach the app. Check your connection and try again." : error;
  return (
    <div className="grid justify-items-start gap-5">
      {message ? <ErrorNote>{message}</ErrorNote> : <p>These reviews haven&apos;t been analysed yet.</p>}
      <button onClick={analyse} className={button.red}>{message ? "Try again" : "Analyse feedback"}</button>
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
    return <button className="cursor-pointer text-ash underline underline-offset-4 hover:text-pale" onClick={() => setState("asking")}>Delete project</button>;
  }
  return (
    <div className="flex flex-wrap items-center gap-4">
      <span role="status">{state === "failed" ? "It wasn't deleted. Try again?" : "Delete it and its reviews for good?"}</span>
      <button className="cursor-pointer font-semibold text-[#ff8a8e] underline underline-offset-4" onClick={remove} disabled={state === "deleting"}>
        {state === "deleting" ? "Deleting…" : "Yes, delete"}
      </button>
      <button className="cursor-pointer font-semibold underline underline-offset-4" onClick={() => setState("idle")} disabled={state === "deleting"}>Keep it</button>
    </div>
  );
}
