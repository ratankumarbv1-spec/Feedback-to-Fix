"use client";

import { button } from "@/components/ui";

export default function ErrorPage() {
  return (
    <main className="mx-auto max-w-7xl px-5 py-24 sm:px-10">
      <h1 className="text-3xl sm:text-4xl">Something went wrong</h1>
      <p className="mt-4 text-ash">Your saved work is safe. Please try again in a moment.</p>
      <button className={`mt-8 ${button.red}`} onClick={() => location.reload()}>Try again</button>
    </main>
  );
}
