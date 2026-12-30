import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { signOut } from "../actions";

export default async function ProjectsLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <>
      <header className="flex items-center justify-between gap-4 bg-ink px-6 py-4 text-white">
        <Link href="/projects" className="rounded bg-marker px-2 py-1 font-bold text-ink">Feedback-to-Fix</Link>
        <div className="flex min-w-0 items-center gap-4">
          <span className="hidden truncate sm:block">{user.name}</span>
          <form action={signOut}><button className="cursor-pointer whitespace-nowrap font-semibold underline">Sign out</button></form>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-10">{children}</main>
    </>
  );
}
