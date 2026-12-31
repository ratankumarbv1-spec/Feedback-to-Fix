import { notFound } from "next/navigation";
import { AnalysePanel, DeleteButton } from "@/components/project-buttons";
import { ProjectName } from "@/components/project-name";
import { SavedResults } from "@/components/saved-results";
import { Split } from "@/components/ui";
import { getDb } from "@/db";
import { requireUser } from "@/lib/auth";
import { getProject } from "@/lib/projects";

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const project = await getProject(getDb(), user.id, (await params).id);
  if (!project) notFound();

  const heading = <ProjectName projectId={project.id} name={project.name} />;

  if (project.status === "analysed") {
    return (
      <SavedResults
        projectId={project.id} corrections={project.corrections.length} reviews={project.reviews} problems={project.problems}
        ungrouped={project.ungrouped} removedQuotes={project.removedQuotes} heading={heading} footer={<DeleteButton projectId={project.id} />}
      />
    );
  }
  return (
    <Split panel={<>{heading}<p className="mt-3 text-ash">Your reviews are saved.</p><div className="mt-8"><DeleteButton projectId={project.id} /></div></>}>
      <AnalysePanel projectId={project.id} error={project.lastError} count={project.reviews.length} />
      <h2 className="mt-10 text-2xl">Saved reviews</h2>
      <ol className="mt-5 grid gap-2">
        {project.reviews.map((r) => (
          <li key={r.number} className="flex gap-5 rounded-[2px] bg-white px-5 py-2.5">
            <span className="w-6 shrink-0 text-slate">{r.number}</span><span className="min-w-0 break-words">{r.text}</span>
          </li>
        ))}
      </ol>
    </Split>
  );
}
