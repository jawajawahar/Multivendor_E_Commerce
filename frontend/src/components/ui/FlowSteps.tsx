import Link from "next/link";
import { ArrowRight } from "lucide-react";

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

/** Compact, clean workflow summary strip aligned with the blue/slate console theme. */
export function FlowSteps({ title, steps }: { title?: string; steps: FlowStep[] }) {
  return (
    <section className="mb-6" aria-label={title || "Workflow"}>
      <ol
        className={`grid w-full grid-cols-2 sm:grid-cols-3 ${
          steps.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-5"
        } gap-3.5`}
      >
        {steps.map((s, i) => {
          const isAttention = Boolean(s.attention);

          const cardContent = (
            <div className="flex flex-col justify-between h-full px-3.5 py-3">
              <div>
                <div className="flex items-center justify-between text-[11px] font-semibold tracking-wide uppercase text-slate-400 mb-1">
                  <span className="font-mono text-[#1B6CF2]">{String(i + 1).padStart(2, "0")}</span>
                  <span>{s.actor}</span>
                </div>

                <h3 className="text-[13.5px] font-bold text-[#0D2459] leading-snug group-hover:text-[#1B6CF2] transition-colors">
                  {s.title}
                </h3>
              </div>

              <div className="mt-2.5 flex items-baseline gap-1.5">
                <span
                  className={`num text-[22px] font-extrabold tracking-tight leading-none ${
                    isAttention ? "text-[#1B6CF2]" : "text-slate-900"
                  }`}
                >
                  {s.count}
                </span>
                <span className="text-[11.5px] font-medium text-slate-500 lowercase">
                  {s.countLabel}
                </span>
              </div>

              <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center text-[12px]">
                {s.href ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-[#1B6CF2] group-hover:text-[#1558C9] transition-colors">
                    Manage
                    <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
                  </span>
                ) : (
                  <span className="font-medium text-slate-400">Automated</span>
                )}
              </div>
            </div>
          );

          return (
            <li key={s.title} className="flex flex-col">
              {s.href ? (
                <Link
                  href={s.href}
                  className={`group flex-1 rounded-xl border transition-all duration-150 bg-white hover:shadow-sm flex flex-col ${
                    isAttention
                      ? "border-[#1B6CF2]/50 hover:border-[#1B6CF2]"
                      : "border-slate-200/90 hover:border-sky-300"
                  }`}
                >
                  {cardContent}
                </Link>
              ) : (
                <div className="flex-1 rounded-xl border border-slate-200/90 bg-white flex flex-col">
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
