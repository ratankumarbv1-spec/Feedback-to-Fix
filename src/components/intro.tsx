"use client";

import { useEffect } from "react";

const SHEETS = [0, 6, 3, 9, 2, 7, 4, 1, 8, 5, 3];
const LIT = 6; // the one that matters

export function Intro() {
  useEffect(() => {
    const timer = setTimeout(() => {
      document.documentElement.dataset.intro = "done";
      try { sessionStorage.setItem("intro", "1"); } catch {} // some browsers block storage
    }, 2050);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div aria-hidden="true" className="intro pointer-events-none fixed inset-0 z-50 grid place-items-center bg-coal">
      <div className="flex w-24 flex-col-reverse gap-1">
        {SHEETS.map((shift, i) => (
          <i key={i} className={`block h-1.5 ${i === LIT ? "lit -ml-4 bg-ember shadow-[0_0_20px_var(--color-ember)]" : "bg-silver"}`}
            style={{ animationDelay: i === LIT ? `${i * 70}ms, 950ms` : `${i * 70}ms`, ...(i === LIT ? {} : { marginLeft: shift, marginRight: 9 - shift }) }} />
        ))}
      </div>
    </div>
  );
}
