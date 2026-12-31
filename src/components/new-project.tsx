"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FILE_TYPES, readFiles } from "@/lib/read-file";
import { MAX_REVIEWS, parsePastedText, type Review } from "@/lib/reviews";
import { Reading } from "./reading";
import { button, ErrorNote, Split } from "./ui";

const field = "mt-2 rounded-[3px] border border-night/40 bg-white px-4 py-2.5 placeholder:text-slate";

export function NewProject() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const count = text.split("\n").filter((line) => line.trim()).length;

  // Whatever the file type, its reviews land in the text box, so the user can check them first.
  async function addFiles(files: File[]) {
    setError("");
    setNote("");
    setLoading(true);
    try {
      const { reviews, usedAi } = await readFiles(files);
      setText((before) => [before.trim(), ...reviews].filter(Boolean).join("\n"));
      const added = `${reviews.length} ${reviews.length === 1 ? "review" : "reviews"} added.`;
      setNote(usedAi
        ? `${added} The AI read them from your file, so compare them with the original before you analyse.`
        : `${added} Check that each review is on its own line.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "We couldn't read that file.");
    } finally {
      setLoading(false);
    }
  }

  async function saveAndAnalyse() {
    setError("");
    if (!name.trim()) return setError("Give your project a name.");
    let reviews: Review[];
    try {
      reviews = parsePastedText(text);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please check your reviews.");
      return;
    }

    setBusy(true);
    try {
      // First save the reviews, so nothing is lost if the AI fails.
      const response = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, reviews: reviews.map((r) => r.text) }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error);
        setBusy(false);
        return;
      }
      // Then analyse. The project page shows the results, or what went wrong and a retry button.
      await fetch(`/api/projects/${data.id}/analyse`, { method: "POST" }).catch(() => null);
      router.push(`/projects/${data.id}`);
    } catch {
      setError("We couldn't reach the app. Check your connection and try again.");
      setBusy(false);
    }
  }

  const panel = (
    <>
      <h1 className="text-3xl sm:text-4xl">New project</h1>
      <p className="mt-4 text-ash">Add up to {MAX_REVIEWS} reviews to each project. The AI sorts them into problems, and every quote is checked against the original.</p>
      <p className="mt-4 text-ash">Use made-up or public reviews only. They are sent to Google&apos;s AI, so crop people&apos;s names out of screenshots first.</p>
    </>
  );

  if (busy) return <Split panel={panel}><Reading count={count} /></Split>;

  return (
    <Split panel={panel}>
      <div className="max-w-3xl">
        <label htmlFor="name" className="font-semibold">Project name</label>
        <input
          id="name" value={name} maxLength={80} onChange={(e) => setName(e.target.value)}
          placeholder="Enter your project name" className={`${field} mb-6 block w-full max-w-md`}
        />
        <label htmlFor="reviews" className="font-semibold">Reviews</label>
        <textarea
          id="reviews" rows={12} value={text} disabled={loading} onChange={(e) => setText(e.target.value)}
          placeholder="Type or paste your reviews here. Put each review on its own line." className={`${field} block w-full disabled:opacity-60`}
        />
        <p role="status" className="mt-3 text-slate">
          {loading ? "Reading your file…" : note || "Or upload a CSV, text, Word or PDF file, or up to 5 screenshots. PDFs and screenshots are read by the AI, which uses 1 of your daily runs."}
        </p>

        {error && <div className="mt-5"><ErrorNote>{error}</ErrorNote></div>}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button className={button.red} onClick={saveAndAnalyse} disabled={loading}>Analyse feedback</button>
          <label className={`${button.outline} has-focus-visible:outline-2 has-focus-visible:outline-offset-3 ${loading ? "pointer-events-none opacity-60" : ""}`}>
            Upload files
            <input
              type="file" accept={FILE_TYPES} multiple className="sr-only" disabled={loading}
              onChange={(e) => {
                const files = [...(e.target.files ?? [])];
                e.target.value = ""; // lets the same file be chosen again
                if (files.length > 0) void addFiles(files);
              }}
            />
          </label>
          <span className={`ml-1 ${count > MAX_REVIEWS ? "font-semibold text-signal" : "text-slate"}`}>
            {count} of {MAX_REVIEWS} reviews{count > MAX_REVIEWS && `. Remove ${count - MAX_REVIEWS} to continue.`}
          </span>
        </div>
      </div>
    </Split>
  );
}
