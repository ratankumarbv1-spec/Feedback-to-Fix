import Link from "next/link";
import { notFound } from "next/navigation";
import { AnalyseButton, DeleteButton } from "@/components/project-buttons";
import { Results } from "@/components/results";
import { getDb } from "@/db";
import { requireUser } from "@/lib/auth";
import { getProject } from "@/lib/projects";

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const project = await getProject(getDb(), user.id, (await params).id);
  if (!project) notFound();

  return (
    <>
      <Link href="/projects" className="font-semibold underline">All projects</Link>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <h1 className="min-w-0 text-3xl font-bold tracking-tight break-words">{project.name}</h1>
        <DeleteButton projectId={project.id} />
      </div>
      {project.status === "analysed" ? (
        <Results projectId={project.id} corrections={project.corrections.length} reviews={project.reviews} problems={project.problems} ungrouped={project.ungrouped} removedQuotes={project.removedQuotes} />
      ) : (
        <>
          <AnalyseButton projectId={project.id} error={project.lastError} />
          <h2 className="mt-8 font-semibold">Saved reviews ({project.reviews.length})</h2>
          <ol className="mt-3 divide-y divide-line rounded-xl border border-line bg-white">
            {project.reviews.map((r) => (
              <li key={r.number} className="flex gap-4 px-5 py-3">
                <span className="w-6 shrink-0 text-muted">{r.number}</span><span className="min-w-0 break-words">{r.text}</span>
              </li>
            ))}
          </ol>
        </>
      )}
    </>
  );
}
