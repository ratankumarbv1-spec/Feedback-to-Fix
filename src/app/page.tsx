import Link from "next/link";

// Analysis runs only on your own computer until sign-in is ready.
const isLocal = !process.env.VERCEL;

const steps = [
  { title: "Add feedback", text: "Paste reviews or upload a CSV file." },
  { title: "See the problems", text: "Ranked by urgency, each with real customer quotes." },
  { title: "Correct the AI", text: "Every correction becomes a test the AI must pass." },
];

export default function Home() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-16 sm:py-24">
      <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">
        <span className="bg-marker px-2">Feedback-to-Fix</span>
      </h1>
      <p className="mt-6 max-w-2xl text-xl sm:text-2xl">
        Turn customer reviews into a ranked list of problems, backed by real quotes.
      </p>
      <ol className="mt-14 grid gap-5 sm:grid-cols-3">
        {steps.map((step, i) => (
          <li key={step.title} className="rounded-xl border border-line bg-white p-6">
            <span className="flex size-9 items-center justify-center rounded-lg bg-ink font-bold text-white">
              {i + 1}
            </span>
            <h2 className="mt-4 text-lg font-semibold">{step.title}</h2>
            <p className="mt-1 text-muted">{step.text}</p>
          </li>
        ))}
      </ol>
      {isLocal ? (
        <Link href="/new" className="mt-10 inline-block rounded-lg bg-ink px-6 py-3 text-lg font-semibold text-white">
          Add feedback
        </Link>
      ) : (
        <p className="mt-10 text-muted">Sign-in is coming next. This app is being built right now.</p>
      )}
    </main>
  );
}
