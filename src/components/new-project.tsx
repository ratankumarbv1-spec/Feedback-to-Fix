"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { parseCsv, parsePastedText, type Review } from "@/lib/reviews";
import { Reading } from "./reading";
import { button, ErrorNote, Split } from "./ui";

const field = "mt-2 rounded-[3px] border border-night/40 bg-white px-4 py-2.5 placeholder:text-slate";

export function NewProject() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [csv, setCsv] = useState<{ name: string; reviews: Review[] } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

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

  async function saveAndAnalyse() {
    setError("");
    if (!name.trim()) return setError("Give your project a name.");
    let reviews: Review[];
    try {
      reviews = csv ? csv.reviews : parsePastedText(text);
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
      <p className="mt-4 text-ash">Add up to 100 reviews. The AI sorts them into problems, and every quote is checked against the original.</p>
      <p className="mt-4 text-ash">Use made-up or public reviews only. They are sent to Google&apos;s AI.</p>
    </>
  );

  if (busy) return <Split panel={panel}><Reading count={count} /></Split>;

  return (
    <Split panel={panel}>
      <div className="max-w-3xl">
        <label htmlFor="name" className="font-semibold">Project name</label>
        <input
          id="name" value={name} maxLength={80} onChange={(e) => setName(e.target.value)}
          placeholder="TiffinBox, December" className={`${field} mb-6 block w-full max-w-md`}
        />
        {csv ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-semibold">{csv.name}</p>
              <button className={button.text} onClick={() => setCsv(null)}>Remove file</button>
            </div>
            <ol className="mt-3 max-h-96 overflow-y-auto rounded-[3px] bg-white">
              {csv.reviews.map((r) => (
                <li key={r.number} className="flex gap-5 border-b border-silver px-5 py-2.5">
                  <span className="w-6 shrink-0 text-slate">{r.number}</span><span className="min-w-0 break-words">{r.text}</span>
                </li>
              ))}
            </ol>
          </>
        ) : (
          <>
            <label htmlFor="reviews" className="font-semibold">Reviews, one per line</label>
            <textarea
              id="reviews" rows={11} value={text} onChange={(e) => setText(e.target.value)}
              placeholder={"Food came 50 minutes late.\nPaid twice and the order still failed."} className={`${field} block w-full`}
            />
          </>
        )}

        {error && <div className="mt-5"><ErrorNote>{error}</ErrorNote></div>}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button className={button.red} onClick={saveAndAnalyse}>Analyse feedback</button>
          <label className={`${button.outline} has-focus-visible:outline-2 has-focus-visible:outline-offset-3`}>
            Upload CSV
            <input
              type="file" accept=".csv,text/csv" className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = ""; // lets the same file be chosen again
                if (file) void chooseFile(file);
              }}
            />
          </label>
          <span className="ml-1 text-slate">{count} {count === 1 ? "review" : "reviews"}</span>
        </div>
      </div>
    </Split>
  );
}
