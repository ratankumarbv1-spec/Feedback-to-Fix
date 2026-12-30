import Link from "next/link";

export default function ProjectNotFound() {
  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">Project not found</h1>
      <p className="mt-2 text-muted">It may have been deleted, or it belongs to another account.</p>
      <Link href="/projects" className="mt-6 inline-block font-semibold underline">Go to your projects</Link>
    </>
  );
}
