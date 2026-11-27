export type Tone = "neutral" | "brand" | "positive" | "warning" | "critical" | "info";

const DOT: Record<Tone, string> = {
  neutral: "bg-ink-4",
  brand: "bg-brand",
  positive: "bg-positive",
  warning: "bg-warning",
  critical: "bg-critical",
  info: "bg-info",
};

const TEXT: Record<Tone, string> = {
  neutral: "text-ink-2",
  brand: "text-brand-ink",
  positive: "text-positive",
  warning: "text-warning",
  critical: "text-critical",
  info: "text-info",
};

/** A small square marker followed by a plain label — used for every status in the app. */
export function StatusMark({ tone, children, onDark }: { tone: Tone; children: React.ReactNode; onDark?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 text-[13px] font-medium whitespace-nowrap ${onDark ? "text-white/80" : TEXT[tone]}`}>
      <span className={`w-[7px] h-[7px] rounded-[2px] shrink-0 ${DOT[tone]}`} aria-hidden="true" />
      {children}
    </span>
  );
}
