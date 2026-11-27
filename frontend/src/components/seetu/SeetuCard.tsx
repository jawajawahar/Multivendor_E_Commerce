import Link from "next/link";
import { CalendarDays, Users } from "lucide-react";
import { formatDate } from "@/lib/format";
import { lkr, SEETU_STATUS, SeetuGroup } from "@/lib/seetu";
import { StatusMark } from "@/components/ui/StatusMark";

export function SeetuCard({ group, href }: { group: SeetuGroup; href: string }) {
  const filled = group.enrolledCount / group.totalMembers;
  const slotsLeft = group.totalMembers - group.enrolledCount;

  return (
    <Link href={href} className="card overflow-hidden flex flex-col hover:shadow-lift hover:border-line-strong transition-shadow">
      <div className="aspect-[4/3] bg-tile relative">
        {group.productImageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={group.productImageUrl} alt="" className="w-full h-full object-cover" />
        )}
        <span className="absolute top-3 left-3 bg-white/95 rounded-md px-2.5 py-1">
          <StatusMark tone={SEETU_STATUS[group.status].tone}>{SEETU_STATUS[group.status].label}</StatusMark>
        </span>
      </div>
      <div className="p-5 flex-1 flex flex-col">
        <p className="t-meta line-clamp-1">{group.productName}</p>
        <h2 className="t-card text-[17px] mt-0.5 line-clamp-2">{group.title}</h2>

        <div className="mt-4 flex items-baseline gap-1.5">
          <span className="num text-[24px] font-bold tracking-[-0.02em]">{lkr(group.monthlyInstallment)}</span>
          <span className="text-ink-3 text-[14px]">/ month × {group.totalMembers}</span>
        </div>
        <p className="t-meta num">Product worth {lkr(group.productPrice)}</p>

        <div className="mt-auto pt-5 space-y-2.5">
          {group.status === "ENROLLING" ? (
            <>
              <div className="h-1.5 rounded-full bg-line overflow-hidden" aria-hidden="true">
                <div className="h-full bg-brand rounded-full" style={{ width: `${filled * 100}%` }} />
              </div>
              <p className="text-[14px] flex items-center gap-1.5 text-ink-2">
                <Users className="w-4 h-4" />
                <span className="num font-semibold text-ink">{slotsLeft}</span> of {group.totalMembers} slots left
              </p>
            </>
          ) : group.status === "ACTIVE" ? (
            <p className="text-[14px] flex items-center gap-1.5 text-ink-2">
              <CalendarDays className="w-4 h-4" />
              Month {group.drawsCompleted + 1} draw{group.nextDrawDate ? ` · ${formatDate(group.nextDrawDate)}` : ""}
            </p>
          ) : (
            <p className="text-[14px] text-ink-3">All {group.totalMembers} members have won</p>
          )}
        </div>
      </div>
    </Link>
  );
}
