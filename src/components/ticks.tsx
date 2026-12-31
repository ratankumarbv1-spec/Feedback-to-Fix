const LEAN = [4, 4, -5, 9, 3, -4, 6];

// One small sheet per mention, like a slice of the review pile.
export function Ticks({ count, urgent, onSilver }: { count: number; urgent: boolean; onSilver: boolean }) {
  const colour = urgent ? (onSilver ? "bg-signal" : "bg-ember shadow-[0_0_6px_#ff343b66]") : onSilver ? "bg-slate" : "bg-ash";
  return (
    <span aria-hidden="true" className="flex flex-wrap gap-[3px]">
      {Array.from({ length: Math.min(count, 40) }, (_, i) => (
        <i key={i} className={`tick h-4 w-[3px] ${colour}`} style={{ rotate: `${LEAN[i % LEAN.length]}deg` }} />
      ))}
    </span>
  );
}
