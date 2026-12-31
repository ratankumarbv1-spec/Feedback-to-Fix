import Link from "next/link";

export const button = {
  red: "inline-block cursor-pointer rounded-[3px] border border-signal bg-signal px-5 py-2.5 font-semibold text-white transition-colors hover:border-[#c8141b] hover:bg-[#c8141b] disabled:cursor-default disabled:opacity-60",
  dark: "inline-block cursor-pointer rounded-[3px] border border-night bg-night px-5 py-2.5 font-semibold text-white transition-colors hover:bg-coal disabled:cursor-default disabled:opacity-60",
  outline: "inline-block cursor-pointer rounded-[3px] border border-current/50 px-5 py-2.5 font-semibold transition-colors hover:border-current/80",
  text: "cursor-pointer font-medium underline decoration-current/40 underline-offset-4 transition-colors hover:decoration-current",
};

export function SiteHeader({ home = "/", nav, children }: { home?: string; nav?: React.ReactNode; children: React.ReactNode }) {
  return (
    <header className="flex h-16 items-center justify-between gap-6 border-b border-seam px-5 sm:px-10">
      <div className="flex items-baseline gap-8">
        <Link href={home} className="font-display text-xl tracking-tight whitespace-nowrap">Feedback-to-Fix</Link>
        {nav}
      </div>
      <div className="flex min-w-0 items-center gap-6 text-right">{children}</div>
    </header>
  );
}

// The app's main layout: a charcoal panel for choosing, and a silver sheet for reading.
export function Split({ panel, children, sheetRef }: { panel: React.ReactNode; children: React.ReactNode; sheetRef?: React.Ref<HTMLElement> }) {
  return (
    <main className="grid lg:min-h-[calc(100svh-4rem)] lg:grid-cols-[23rem_1fr]">
      <div className="min-w-0 px-5 py-8 sm:px-10 lg:pr-8 lg:pt-10">{panel}</div>
      <section ref={sheetRef} className="min-w-0 bg-silver px-5 py-8 text-night sm:px-10 lg:pt-10">
        <div className="max-w-5xl">{children}</div>
      </section>
    </main>
  );
}

export function ErrorNote({ children }: { children: React.ReactNode }) {
  return <p role="alert" className="rounded-[3px] border-l-4 border-signal bg-white px-4 py-3 font-medium text-night">{children}</p>;
}
