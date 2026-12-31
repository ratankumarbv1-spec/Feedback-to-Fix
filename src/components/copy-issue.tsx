"use client";

import { useState } from "react";
import { issueText } from "@/lib/issue";
import type { Problem } from "@/lib/problems";
import { button } from "./ui";

export function CopyIssue({ problem }: { problem: Problem }) {
  const [state, setState] = useState<"idle" | "copied" | "blocked">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(issueText(problem));
      setState("copied");
      setTimeout(() => setState((s) => (s === "copied" ? "idle" : s)), 2500);
    } catch {
      setState("blocked");
    }
  }

  return (
    <>
      <button
        onClick={copy} title="Copies this problem as a task you can paste into GitHub or Jira"
        className={button.dark}
      >
        {state === "copied" ? "Copied ✓" : "Copy issue"}
      </button>
      <span role="status" className="sr-only">{state === "copied" ? "Issue copied" : ""}</span>
      {state === "blocked" && (
        <label className="w-full">
          Your browser blocked copying. Select this text and copy it yourself:
          <textarea readOnly rows={8} value={issueText(problem)} onFocus={(e) => e.target.select()} className="mt-2 w-full rounded-[3px] border border-night/40 bg-white p-3 text-base" />
        </label>
      )}
    </>
  );
}
