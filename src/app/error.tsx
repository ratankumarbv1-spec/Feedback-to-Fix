"use client";

export default function ErrorPage() {
  return (
    <main className="mx-auto max-w-xl px-6 py-24">
      <h1 className="text-3xl font-bold tracking-tight">Something went wrong</h1>
      <p className="mt-2 text-muted">Your saved work is safe. Please try again in a moment.</p>
      <button className="mt-6 cursor-pointer rounded-lg bg-ink px-5 py-3 font-semibold text-white" onClick={() => location.reload()}>
        Try again
      </button>
    </main>
  );
}
