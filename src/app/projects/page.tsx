import Link from "next/link";
import { getDb } from "@/db";
import { requireUser } from "@/lib/auth";
import { listProjects } from "@/lib/projects";

const status = { draft: "Not analysed yet", analysed: "Analysed", failed: "Needs another try" };
const date = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });

export default async function ProjectsPage() {
  const user = await requireUser();
  const projects = await listProjects(getDb(), user.id);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight">Your projects</h1>
        <Link href="/projects/new" className="rounded-lg bg-ink px-5 py-3 font-semibold text-white">New project</Link>
      </div>
      {projects.length === 0 ? (
        <p className="mt-6 rounded-xl border border-line bg-white p-6 text-muted">
          No projects yet. Create one and add some customer reviews to see what to fix first.
        </p>
      ) : (
        <ul className="mt-6 divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">
          {projects.map((p) => (
            <li key={p.id}>
              <Link href={`/projects/${p.id}`} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-6 py-4 hover:bg-page/40">
                <span className="font-semibold break-words">{p.name}</span>
                <span className="text-muted">
                  {p.reviews} {p.reviews === 1 ? "review" : "reviews"}, {date.format(p.createdAt)}. {status[p.status]}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
