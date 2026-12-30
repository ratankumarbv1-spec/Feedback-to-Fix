"use client";

import { useState } from "react";
import type { Analysis } from "@/lib/problems";
import { parseCsv, parsePastedText, type Review } from "@/lib/reviews";
import { Results } from "./results";

const primary = "rounded-lg bg-ink px-5 py-3 font-semibold text-white disabled:opacity-60";
const secondary = "cursor-pointer rounded-lg border border-line bg-white px-5 py-3 font-semibold";

export function Workspace() {
  const [text, setText] = useState("");
  const [csv, setCsv] = useState<{ name: string; reviews: Review[] } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ reviews: Review[]; analysis: Analysis } | null>(null);

  const pastedCount = text.split("\n").filter((line) => line.trim()).length;
  const count = csv ? csv.reviews.length : pastedCount;

  async function chooseFile(file: File) {
    setError("");
    try {
      setCsv({ name: file.name, reviews: parseCsv(await file.text()) });
    } catch (e) {
      setCsv(null);
      setError(e instanceof Error ? e.message : "We couldn't read that file.");
    }
  }

  async function analyse() {
    setError("");
    let reviews: Review[];
    try {
      reviews = csv ? csv.reviews : parsePastedText(text);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please check your reviews.");
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/analyse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviews: reviews.map((r) => r.text) }),
      });
      const data = await response.json();
      if (response.ok) setResult({ reviews, analysis: data });
      else setError(data.error);
    } catch {
      setError("We couldn't reach the app. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (result) return <Results {...result} onBack={() => setResult(null)} />;

  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">Add feedback</h1>
      <p className="mt-2 text-muted">Use made-up or public reviews only. They are sent to Google&apos;s AI.</p>

      <div className="mt-6 rounded-xl border border-line bg-white p-6">
        {csv ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-semibold">{csv.name}</p>
              <button className="font-semibold underline" onClick={() => setCsv(null)} disabled={busy}>Remove file</button>
            </div>
            <ol className="mt-4 max-h-80 divide-y divide-line overflow-y-auto rounded-lg border border-line">
              {csv.reviews.map((r) => (
                <li key={r.number} className="flex gap-4 px-4 py-3">
                  <span className="w-6 shrink-0 text-muted">{r.number}</span>{r.text}
                </li>
              ))}
            </ol>
          </>
        ) : (
          <>
            <label htmlFor="reviews" className="font-semibold">Paste reviews, one per line</label>
            <textarea
              id="reviews" rows={10} value={text} disabled={busy}
              onChange={(e) => setText(e.target.value)}
              placeholder={"Food came 50 minutes late.\nPaid twice and the order still failed."}
              className="mt-2 w-full rounded-lg border border-line p-4"
            />
          </>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-4">
          <button className={primary} onClick={analyse} disabled={busy}>
            {busy ? "Reading your reviews…" : "Analyse feedback"}
          </button>
          <label className={`${secondary} focus-within:outline-2 ${busy ? "pointer-events-none opacity-60" : ""}`}>
            Upload CSV
            <input
              type="file" accept=".csv,text/csv" className="sr-only" disabled={busy}
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = ""; // lets the same file be chosen again
                if (file) void chooseFile(file);
              }}
            />
          </label>
          <span className="text-muted">{count} {count === 1 ? "review" : "reviews"}</span>
        </div>
        {busy && <p role="status" className="mt-4 text-muted">This usually takes a few seconds, but can take up to 90.</p>}
        {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-4 py-3 font-medium text-red-800">{error}</p>}
      </div>
    </>
  );
}
