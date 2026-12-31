import Link from "next/link";
import { HeroScene } from "@/components/hero-scene";
import { Intro } from "@/components/intro";
import { button } from "@/components/ui";
import { getUser } from "@/lib/auth";
import { signIn } from "./actions";

// Every part of the page lines up to these edges.
const frame = "mx-auto w-full max-w-7xl px-5 sm:px-10";

const steps = [
  { title: "Add your reviews", text: "Paste them, or upload a file or screenshots. The AI sorts them into problems and puts the most urgent first." },
  { title: "Check the evidence", text: "Each problem shows the customers' own words. If a quote isn't in the original review, it's removed." },
  { title: "Correct the AI", text: "Move any review it got wrong. Your corrections become a test, so you can see if it agrees with you next time." },
  { title: "Hand it over", text: "Copy a problem as a ready-made task and paste it into GitHub or Jira." },
];

export default async function Home({ searchParams }: { searchParams: Promise<{ signin?: string }> }) {
  const failed = (await searchParams).signin === "failed";
  const user = await getUser();

  return (
    <>
      <Intro />
      <div className="relative isolate flex min-h-svh flex-col overflow-hidden bg-[#2b2d32]">
        {/* On phones the scene sits below the text. On larger screens it fills the page. */}
        <div className="absolute inset-x-0 bottom-0 -z-10 h-[46svh] max-lg:[mask-image:linear-gradient(transparent,black_30%)] lg:inset-0 lg:h-auto">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/hero/still.webp" alt="" fetchPriority="high" className="absolute inset-0 size-full object-cover object-[78%_50%] lg:object-right" />
          <HeroScene />
        </div>

        <header className={`${frame} flex h-20 items-center justify-between`}>
          <span className="font-display text-xl tracking-tight">Feedback-to-Fix</span>
          {user && <Link href="/projects" className={button.text}>Your projects</Link>}
        </header>

        <main className={`${frame} flex flex-1 flex-col pt-8 pb-[46svh] lg:justify-center lg:pt-0 lg:pb-20`}>
          <h1 className="max-w-[13ch] text-[clamp(2.5rem,4.6vw,4.25rem)] leading-[1.06]">Find the problem hiding in your reviews</h1>
          <p className="mt-5 max-w-[27rem] text-[#e3e6e9] sm:text-lg">
            Paste your customer reviews. See what to fix first, with the exact words that prove it.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/demo" className={button.red}>Try the demo</Link>
            {user
              ? <Link href="/projects" className={`${button.outline} bg-coal/40`}>Go to your projects</Link>
              : <form action={signIn}><button className={`${button.outline} bg-coal/40`}>Continue with Google</button></form>}
          </div>
          {failed && <p role="alert" className="mt-5 font-medium">Sign-in didn&apos;t finish. Please try again.</p>}
        </main>
      </div>

      <section className="bg-silver py-16 text-night lg:py-24">
        <div className={`${frame} grid gap-8 lg:grid-cols-[1fr_1.7fr] lg:gap-16`}>
          <h2 className="max-w-[15ch] text-3xl sm:text-4xl">From a pile of reviews to one clear task</h2>
          <ol className="border-t border-night/20">
            {steps.map((step) => (
              <li key={step.title} className="grid gap-x-8 gap-y-1 border-b border-night/20 py-5 sm:grid-cols-[11rem_1fr]">
                <h3 className="font-semibold">{step.title}</h3>
                <p className="max-w-[34rem] text-slate">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
