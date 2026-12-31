import Link from "next/link";
import { notFound } from "next/navigation";
import { RetestButton } from "@/components/retest-button";
import { button, Split } from "@/components/ui";
import { getDb } from "@/db";
import { requireUser } from "@/lib/auth";
import { DAILY_RUNS, getProject } from "@/lib/projects";

export default async function ScorePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const project = await getProject(getDb(), user.id, (await params).id);
  if (!project) notFound();

  const { corrections, lastScore, previousScore } = project;
  const untested = corrections.filter((c) => c.retest === null).length;

  const panel = (
    <>
      <h1 className="text-3xl sm:text-4xl">Does the AI agree with you now?</h1>
      <p className="mt-4 text-ash">
        The AI sorts the reviews you corrected again, without seeing your answers. The score is how often it picks the same group as you.
      </p>
      <p className="mt-4"><Link href={`/projects/${project.id}`} className={button.text}>Back to {project.name}</Link></p>
      {corrections.length > 0 && (
        <>
          {lastScore !== null && (
            <div className="mt-8 border-t border-seam pt-8">
              <p className="display text-6xl">{lastScore}%</p>
              <p className="mt-2 text-ash">{previousScore === null ? "First re-test" : `Previous score: ${previousScore}%`}</p>
              {untested > 0 && (
                <p className="mt-2">{untested} {untested === 1 ? "correction is" : "corrections are"} newer than this score. Re-test to include {untested === 1 ? "it" : "them"}.</p>
              )}
            </div>
          )}
          <div className="mt-6"><RetestButton projectId={project.id} /></div>
          <p className="mt-3 text-ash">Uses 1 of your {DAILY_RUNS} AI runs a day.</p>
        </>
      )}
    </>
  );

  return (
    <Split panel={panel}>
      <h2 className="text-3xl sm:text-4xl">Your corrections</h2>
      {corrections.length === 0 ? (
        <p className="mt-4 max-w-[36rem] text-slate">
          You haven&apos;t corrected anything yet. Open the project and move a review the AI put in the wrong group.
        </p>
      ) : (
        <ul className="mt-6 grid gap-2.5">
          {corrections.map((c) => (
            <li key={c.review} className="rounded-[2px] bg-white px-5 py-4">
              <p className="font-medium break-words">{c.text} <span className="font-normal whitespace-nowrap text-slate">Review {c.review}</span></p>
              <dl className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-3">
                <div><dt className="text-slate">AI said first</dt><dd>{c.from}</dd></div>
                <div><dt className="text-slate">You said</dt><dd>{c.correct}</dd></div>
                <div>
                  <dt className="text-slate">Latest re-test</dt>
                  <dd className={c.retest === null ? "" : `font-semibold ${c.retest === c.correct ? "" : "text-signal"}`}>
                    {c.retest === null ? "Not tested yet" : `${c.retest === c.correct ? "✓" : "✗"} ${c.retest}`}
                  </dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
      )}
    </Split>
  );
}
