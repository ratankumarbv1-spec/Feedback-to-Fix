"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { button } from "./ui";

type Named = { projectId: string; name: string };

function RenameButton({ name, onClick }: { name: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick} aria-label={`Rename ${name}`} title="Rename"
      className="relative z-10 -my-1 inline-grid size-9 shrink-0 cursor-pointer place-items-center rounded-[3px] text-ash transition-colors hover:text-pale"
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[1.125rem]" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17z" /><path d="m14.5 7.5 3 3" />
      </svg>
    </button>
  );
}

function RenameForm({ projectId, name, onClose }: Named & { onClose: () => void }) {
  const router = useRouter();
  const [draft, setDraft] = useState(name);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [refreshing, startRefresh] = useTransition();
  const busy = saving || refreshing;
  const id = `name-${projectId}`;

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (draft.trim() === name) return onClose();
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
      onClose();
    });
  }

  return (
    <form onSubmit={save} onKeyDown={(e) => { if (e.key === "Escape" && !busy) onClose(); }} className="max-w-md">
      <label htmlFor={id} className="font-medium">Project name</label>
      <input
        id={id} value={draft} maxLength={80} disabled={busy} autoFocus onFocus={(e) => e.target.select()}
        onChange={(e) => setDraft(e.target.value)}
        className="mt-2 block w-full rounded-[3px] border border-ash bg-white px-4 py-2.5 text-night"
      />
      {error && <p role="alert" className="mt-3 text-[#ff8a8e]">{error}</p>}
      <div className="mt-3 flex items-center gap-5">
        <button className={button.red} disabled={busy}>{busy ? "Saving…" : "Save name"}</button>
        <button type="button" className={button.text} onClick={onClose} disabled={busy}>Cancel</button>
      </div>
    </form>
  );
}

// The heading on a project's own page.
export function ProjectName({ projectId, name }: Named) {
  const [editing, setEditing] = useState(false);
  if (editing) return <RenameForm projectId={projectId} name={name} onClose={() => setEditing(false)} />;
  return (
    <div className="flex items-center gap-2">
      <h1 className="min-w-0 text-3xl break-words sm:text-4xl">{name}</h1>
      <RenameButton name={name} onClick={() => setEditing(true)} />
    </div>
  );
}

// One line in the project list. The whole line opens the project, except the pencil.
export function ProjectRow({ projectId, name, details }: Named & { details: string }) {
  const [editing, setEditing] = useState(false);
  return (
    <li className="group relative border-b border-seam py-5">
      {editing ? <RenameForm projectId={projectId} name={name} onClose={() => setEditing(false)} /> : (
        <div className="grid items-center gap-x-8 gap-y-1 sm:grid-cols-[1fr_auto]">
          <div className="flex min-w-0 items-center gap-1.5">
            <Link
              href={`/projects/${projectId}`}
              className="min-w-0 text-lg font-medium break-words underline decoration-transparent underline-offset-4 transition-colors after:absolute after:inset-0 group-hover:decoration-current/50"
            >
              {name}
            </Link>
            <RenameButton name={name} onClick={() => setEditing(true)} />
          </div>
          <span className="text-ash">{details}</span>
        </div>
      )}
    </li>
  );
}
