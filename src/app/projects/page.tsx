import Link from "next/link";
import { ProjectRow } from "@/components/project-name";
import { button } from "@/components/ui";
import { getDb } from "@/db";
import { requireUser } from "@/lib/auth";
import { listProjects, MAX_PROJECTS } from "@/lib/projects";

const status = { draft: "Not analysed yet", analysed: "Analysed", failed: "Needs another try" };
const date = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });

export default async function ProjectsPage() {
  const user = await requireUser();
  const projects = await listProjects(getDb(), user.id);

  return (
    <main className="mx-auto max-w-5xl px-5 py-10 sm:px-10 lg:py-14">
      <div className="flex flex-wrap items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl sm:text-4xl">Your projects</h1>
          <p className="mt-2 text-ash">
            {projects.length} of {MAX_PROJECTS} projects used.{projects.length >= MAX_PROJECTS && " Delete one to add another."}
          </p>
        </div>
        <Link href="/projects/new" className={button.red}>New project</Link>
      </div>
      {projects.length === 0 ? (
        <div className="mt-8 bg-silver px-6 py-10 text-night sm:px-10">
          <h2 className="text-2xl">Nothing here yet</h2>
          <p className="mt-3 max-w-[34rem] text-slate">
            Create a project and add some customer reviews to see what to fix first. No reviews to hand?{" "}
            <Link href="/demo" className="font-semibold text-night underline underline-offset-4">Look at the demo</Link>.
          </p>
        </div>
      ) : (
        <ul className="mt-8 border-t border-seam">
          {projects.map((p) => (
            <ProjectRow
              key={p.id} projectId={p.id} name={p.name}
              details={`${p.reviews} ${p.reviews === 1 ? "review" : "reviews"}, ${date.format(p.createdAt)}. ${status[p.status]}`}
            />
          ))}
        </ul>
      )}
    </main>
  );
}
