import Link from "next/link";
import { button } from "@/components/ui";

export default function ProjectNotFound() {
  return (
    <main className="px-5 py-10 sm:px-10">
      <h1 className="text-3xl sm:text-4xl">Project not found</h1>
      <p className="mt-4 text-ash">It may have been deleted, or it belongs to another account.</p>
      <Link href="/projects" className={`mt-8 ${button.red}`}>Go to your projects</Link>
    </main>
  );
}
