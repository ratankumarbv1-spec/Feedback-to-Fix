"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { button } from "./ui";

// The project's heading, which turns into a small form when the user wants to rename it.
export function ProjectName({ projectId, name }: { projectId: string; name: string }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [refreshing, startRefresh] = useTransition();
  const busy = saving || refreshing;

  function close() {
    setEditing(false);
    setError("");
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (draft.trim() === name) return close();
    setSaving(true);
    setError("");
    const response = await fetch(`/api/projects/${projectId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: draft }),
    }).catch(() => null);
    setSaving(false);
    if (!response?.ok) {
      setError((await response?.json().catch(() => null))?.error ?? "The name wasn't saved. Please try again.");
      return;
    }
    // Close the form once the new name has arrived, so the old one never flashes up.
    startRefresh(() => {
      router.refresh();
      close();
    });
  }

  if (!editing) {
    return (
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h1 className="min-w-0 text-3xl break-words sm:text-4xl">{name}</h1>
        <button
          onClick={() => { setDraft(name); setEditing(true); }}
          className="cursor-pointer text-[0.9375rem] text-ash underline decoration-current/40 underline-offset-4 transition-colors hover:text-pale"
        >
          Rename
        </button>
      </div>
    );
  }
  return (
    <form onSubmit={save} onKeyDown={(e) => { if (e.key === "Escape" && !busy) close(); }}>
      <label htmlFor="project-name" className="font-medium">Project name</label>
      <input
        id="project-name" value={draft} maxLength={80} disabled={busy} autoFocus onFocus={(e) => e.target.select()}
        onChange={(e) => setDraft(e.target.value)}
        className="mt-2 block w-full rounded-[3px] border border-ash bg-white px-4 py-2.5 text-night"
      />
      {error && <p role="alert" className="mt-3 text-[#ff8a8e]">{error}</p>}
      <div className="mt-3 flex items-center gap-5">
        <button className={button.red} disabled={busy}>{busy ? "Saving…" : "Save name"}</button>
        <button type="button" className={button.text} onClick={close} disabled={busy}>Cancel</button>
      </div>
    </form>
  );
}
