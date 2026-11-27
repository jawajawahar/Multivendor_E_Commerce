import Link from "next/link";
import { ArrowRight, ChevronRight, CheckCircle2, AlertCircle } from "lucide-react";

export interface FlowStep {
  title: string;
  /** Who does this step, e.g. "You" or "Admin". */
  actor: string;
  count: number;
  countLabel: string;
  href?: string;
  /** Highlight as needing action now. */
  attention?: boolean;
}

function getActorBadge(actor: string) {
  const norm = actor.toLowerCase().trim();
  if (norm === "you") {
    return {
      bg: "bg-emerald-50 text-emerald-700 border-emerald-200/70",
      dot: "bg-emerald-500",
    };
  }
  if (norm === "hashnate" || norm === "admin") {
    return {
      bg: "bg-brand-tint text-brand-ink border-brand/25",
      dot: "bg-brand",
    };
  }
  if (norm === "shoppers" || norm === "sellers" || norm === "customers") {
    return {
      bg: "bg-blue-50 text-blue-700 border-blue-200/70",
      dot: "bg-blue-500",
    };
  }
  return {
    bg: "bg-paper text-ink-3 border-line",
    dot: "bg-ink-4",
  };
}

/** A numbered, spaced modern workflow pipeline with live status counts and clean UX. */
export function FlowSteps({ title, steps }: { title?: string; steps: FlowStep[] }) {
  return (
    <section className="mb-8" aria-label={title || "Workflow"}>
      {/* Spaced Individual Workflow Cards */}
      <ol
        className={`grid grid-cols-1 sm:grid-cols-2 ${
          steps.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3 xl:grid-cols-5"
        } gap-4 sm:gap-5`}
      >
        {steps.map((s, i) => {
          const actorBadge = getActorBadge(s.actor);
          const isAttention = Boolean(s.attention);

          const cardContent = (
            <div className="flex flex-col justify-between h-full p-5 sm:p-6 min-h-[185px]">
              {/* Top row: Step number pill + Actor Badge */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-6 h-6 rounded-md text-[11.5px] font-black font-mono flex items-center justify-center shrink-0 transition-all ${
                        isAttention
                          ? "bg-warning text-white shadow-xs ring-2 ring-warning/25 animate-pulse"
                          : "bg-sky-50 text-sky-800 border border-sky-200/70 group-hover:bg-sky-600 group-hover:text-white group-hover:border-sky-600"
                      }`}
                    >
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold uppercase tracking-wider border ${actorBadge.bg}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${actorBadge.dot}`} />
                      {s.actor}
                    </span>
                  </div>

                  {/* Flow connector indicator on non-last steps */}
                  {i < steps.length - 1 && (
                    <ChevronRight className="w-4 h-4 text-sky-300 hidden xl:block -mr-1" />
                  )}
                </div>

                {/* Stage Title */}
                <h3 className="text-[15px] sm:text-[16px] font-bold text-slate-900 leading-snug group-hover:text-sky-700 transition-colors">
                  {s.title}
                </h3>
              </div>

              {/* Middle row: Big Metric Counter */}
              <div className="mt-4 pt-1">
                <div className="flex items-baseline gap-2">
                  <span
                    className={`num text-[28px] sm:text-[34px] font-black tracking-[-0.03em] leading-none ${
                      isAttention ? "text-amber-600" : "text-slate-900"
                    }`}
                  >
                    {s.count}
                  </span>
                  <span className="text-[11px] font-bold text-slate-500 bg-slate-100/90 px-2 py-0.5 rounded uppercase tracking-wider">
                    {s.countLabel}
                  </span>
                </div>

                {/* Attention banner badge if action is pending */}
                {isAttention && (
                  <div className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                    <AlertCircle className="w-3 h-3" />
                    Action Required
                  </div>
                )}
              </div>

              {/* Bottom row: Action Link / Status */}
              <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center justify-between text-[13px]">
                {s.href ? (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-sky-600 group-hover:text-sky-800 transition-colors">
                    Manage Step
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-400">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    Automated
                  </span>
                )}
              </div>
            </div>
          );

          return (
            <li key={s.title} className="relative flex flex-col">
              {s.href ? (
                <Link
                  href={s.href}
                  className={`group flex-1 rounded-2xl border transition-all duration-200 bg-white shadow-xs hover:shadow-md hover:-translate-y-0.5 flex flex-col ${
                    isAttention
                      ? "border-amber-300 bg-white ring-2 ring-amber-300/40 hover:border-amber-400"
                      : "border-slate-200/90 hover:border-sky-300"
                  }`}
                >
                  {cardContent}
                </Link>
              ) : (
                <div
                  className={`flex-1 rounded-2xl border transition-all duration-200 bg-white shadow-xs flex flex-col ${
                    isAttention
                      ? "border-amber-300 ring-2 ring-amber-300/40"
                      : "border-slate-200/90"
                  }`}
                >
                  {cardContent}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}