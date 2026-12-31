// Shown while the AI works: a pile with one sheet per review, and a red light passing through it.
export function Reading({ count }: { count: number }) {
  const sheets = Math.min(count, 40);
  return (
    <div className="grid place-items-center gap-6 bg-coal px-6 py-14 text-center text-pale">
      <div aria-hidden="true" className="flex w-44 flex-col gap-[3px]">
        {Array.from({ length: sheets }, (_, i) => (
          <i key={i} className="reading block h-[5px] bg-silver"
            style={{ animationDelay: `${(i / sheets) * 2.6 - 2.6}s`, marginLeft: `${(i * 7) % 5 * 4}px`, marginRight: `${(i * 5) % 4 * 5}px` }} />
        ))}
      </div>
      <div role="status">
        <p className="display text-2xl">Reading {count} {count === 1 ? "review" : "reviews"}</p>
        <p className="mt-2 text-ash">This usually takes a few seconds, but can take up to 90.</p>
      </div>
    </div>
  );
}
