import Link from "next/link";
import { button } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-7xl px-5 py-24 sm:px-10">
      <h1 className="text-3xl sm:text-4xl">Page not found</h1>
      <p className="mt-4 text-ash">Check the address, or start again from the home page.</p>
      <Link href="/" className={`mt-8 ${button.red}`}>Go to the home page</Link>
    </main>
  );
}
