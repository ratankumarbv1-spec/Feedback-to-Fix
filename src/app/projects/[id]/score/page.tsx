import Link from "next/link";
import { notFound } from "next/navigation";
import { RetestButton } from "@/components/retest-button";
import { getDb } from "@/db";
import { requireUser } from "@/lib/auth";
import { DAILY_RUNS, getProject } from "@/lib/projects";

export default async function ScorePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const project = await getProject(getDb(), user.id, (await params).id);
  if (!project) notFound();

  const { corrections, lastScore, previousScore } = project;
  const untested = corrections.filter((c) => c.retest === null).length;

  return (
    <>
      <Link href={`/projects/${project.id}`} className="font-semibold underline">Back to {project.name}</Link>
      <h1 className="mt-3 text-3xl font-bold tracking-tight">Does the AI agree with you now?</h1>
      <p className="mt-2 max-w-2xl text-muted">
        The AI sorts the reviews you corrected again, without seeing your answers. The score is how often it picks the same group as you.
      </p>

      {corrections.length === 0 ? (
        <p className="mt-6 rounded-xl border border-line bg-white p-6">
          You haven&apos;t corrected anything yet. Open the project and move a review the AI put in the wrong group.
        </p>
      ) : (
        <>
          <div className="mt-6 flex flex-wrap items-center gap-x-10 gap-y-5 rounded-xl border border-line bg-white p-6">
            {lastScore !== null && (
              <div>
                <p className="text-5xl font-bold tracking-tight"><span className="bg-marker px-2">{lastScore}%</span></p>
                <p className="mt-2 text-muted">{previousScore === null ? "First re-test" : `Previous score: ${previousScore}%`}</p>
              </div>
            )}
            <div>
              <RetestButton projectId={project.id} />
              <p className="mt-2 text-sm text-muted">Uses 1 of your {DAILY_RUNS} AI runs a day.</p>
            </div>
          </div>
          {lastScore !== null && untested > 0 && (
            <p className="mt-4">{untested} {untested === 1 ? "correction is" : "corrections are"} newer than this score. Re-test to include {untested === 1 ? "it" : "them"}.</p>
          )}
          <h2 className="mt-8 font-semibold">Your corrections ({corrections.length})</h2>
          <ul className="mt-3 divide-y divide-line rounded-xl border border-line bg-white">
            {corrections.map((c) => (
              <li key={c.review} className="px-6 py-4">
                <p className="font-medium break-words">{c.text} <span className="font-normal whitespace-nowrap text-muted">Review {c.review}</span></p>
                <dl className="mt-2 grid gap-x-6 gap-y-1 sm:grid-cols-3">
                  <div><dt className="text-sm text-muted">AI said first</dt><dd>{c.from}</dd></div>
                  <div><dt className="text-sm text-muted">You said</dt><dd>{c.correct}</dd></div>
                  <div>
                    <dt className="text-sm text-muted">Latest re-test</dt>
                    <dd className={c.retest === null ? "" : c.retest === c.correct ? "font-semibold text-green-800" : "font-semibold text-red-800"}>
                      {c.retest === null ? "Not tested yet" : `${c.retest === c.correct ? "✓" : "✗"} ${c.retest}`}
                    </dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
