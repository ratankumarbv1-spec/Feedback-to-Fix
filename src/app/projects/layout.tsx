import Link from "next/link";
import { button, SiteHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { signOut } from "../actions";

export default async function ProjectsLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <>
      <SiteHeader home="/projects" nav={<Link href="/projects" className="text-ash transition-colors hover:text-pale max-sm:hidden">Projects</Link>}>
        <span className="hidden truncate text-ash sm:block">{user.name}</span>
        <form action={signOut}><button className={`${button.text} whitespace-nowrap`}>Sign out</button></form>
      </SiteHeader>
      {children}
    </>
  );
}
