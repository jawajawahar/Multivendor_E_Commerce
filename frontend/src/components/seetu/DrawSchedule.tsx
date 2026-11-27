import { formatDate } from "@/lib/format";
import { SeetuDraw, SeetuGroup } from "@/lib/seetu";

const addMonths = (iso: string, months: number) => {
  const d = new Date(`${iso}T00:00:00`);
  d.setMonth(d.getMonth() + months);
  return d.toISOString();
};

/** Month-by-month timeline: who won each past draw and when the next ones are. */
export function DrawSchedule({ group, draws, nameFor }: { group: SeetuGroup; draws: SeetuDraw[]; nameFor?: (d: SeetuDraw) => string }) {
  const byMonth = new Map(draws.map((d) => [d.monthNumber, d]));
  const current = group.status === "ACTIVE" ? group.drawsCompleted + 1 : null;

  return (
    <ol className="divide-y divide-line">
      {Array.from({ length: group.totalMembers }, (_, i) => i + 1).map((m) => {
        const draw = byMonth.get(m);
        const date = draw ? draw.drawnAt : group.firstDrawDate ? addMonths(group.firstDrawDate, m - 1) : null;
        return (
          <li key={m} className={`flex items-center gap-4 px-5 py-3 ${m === current ? "bg-brand-tint/60" : ""}`}>
            <span className={`num w-9 text-[13px] font-bold ${draw ? "text-positive" : m === current ? "text-brand" : "text-ink-4"}`}>M{m}</span>
            <span className="flex-1 min-w-0 text-[15px]">
              {draw ? (
                <>
                  <span className="font-semibold">Token {draw.winnerToken}</span>
                  <span className="text-ink-2"> · {nameFor ? nameFor(draw) : draw.winnerName}</span>
                </>
              ) : m === current ? (
                <span className="font-semibold text-brand-ink">Next draw</span>
              ) : (
                <span className="text-ink-3">Upcoming</span>
              )}
            </span>
            <span className="t-meta num whitespace-nowrap">{date ? formatDate(date) : "Starts when full"}</span>
          </li>
        );
      })}
    </ol>
  );
}
