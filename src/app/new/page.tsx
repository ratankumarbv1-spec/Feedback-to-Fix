import Link from "next/link";
import { Workspace } from "./workspace";

export default function NewAnalysisPage() {
  return (
    <>
      <header className="bg-ink px-6 py-4">
        <Link href="/" className="rounded bg-marker px-2 py-1 font-bold">Feedback-to-Fix</Link>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-10"><Workspace /></main>
    </>
  );
}
