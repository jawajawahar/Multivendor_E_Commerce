"use client";

import { useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { useAdmin } from "@/lib/console-state";
import { DISPUTE_STATUS, DISPUTE_TYPE_LABEL, isOpenDispute } from "@/lib/labels";
import { formatDate, lkr } from "@/lib/format";
import { Dispute } from "@/lib/types";
import { ActionError, LoadState, PageHeader, Tabs } from "@/components/console/ConsoleShell";
import { Dialog } from "@/components/ui/Dialog";
import { StatusMark } from "@/components/ui/StatusMark";

type Filter = "OPEN" | "CLOSED";

export default function AdminDisputesPage() {
  const { disputes, storeName, loading, error, reload } = useAdmin();
  const [filter, setFilter] = useState<Filter>("OPEN");
  const [deciding, setDeciding] = useState<Dispute | null>(null);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const shown = disputes.filter((d) => (filter === "OPEN" ? isOpenDispute(d.status) : !isOpenDispute(d.status)));

  const decide = async (refund: boolean) => {
    if (!deciding) return;
    setSaving(true);
    setActionError(null);
    try {
      await api.resolveDispute(deciding.id, refund ? "RESOLVED_BUYER_FAVORED" : "RESOLVED_SELLER_FAVORED", notes.trim() || (refund ? "Refund approved" : "Claim rejected"));
      await reload();
      setDeciding(null);
      setNotes("");
    } catch (e) {
      setActionError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Disputes"
        description="A shopper reports a problem, the seller can reply, then you decide. The disputed amount is held from the seller's payout until you do."
      />

      <Tabs
        value={filter}
        onChange={setFilter}
        items={[
          { id: "OPEN", label: "Needs a decision", count: disputes.filter((d) => isOpenDispute(d.status)).length },
          { id: "CLOSED", label: "Decided", count: disputes.filter((d) => !isOpenDispute(d.status)).length },
        ]}
      />

      <LoadState loading={loading} error={error} onRetry={reload}>
        {shown.length === 0 ? (
          <div className="card px-5 py-14 text-center text-ink-3">{filter === "OPEN" ? "No open disputes." : "No decided disputes yet."}</div>
        ) : (
          <div className="space-y-3">
            {shown.map((d) => (
              <article key={d.id} className="card p-5 grid gap-4 md:grid-cols-[1fr_auto] md:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <h2 className="t-card text-[17px]">{DISPUTE_TYPE_LABEL[d.type] ?? d.type}</h2>
                    <StatusMark tone={DISPUTE_STATUS[d.status].tone}>{DISPUTE_STATUS[d.status].label}</StatusMark>
                  </div>
                  <p className="mt-1.5 text-[15px] font-semibold">&ldquo;{d.reason}&rdquo;</p>
                  {d.description && <p className="text-ink-2 text-[15px] mt-0.5">{d.description}</p>}
                  {d.vendorResponse && (
                    <p className="mt-2 text-[15px] border-l-[3px] border-line-strong pl-3 text-ink-2">
                      <span className="font-semibold text-ink">Seller replied:</span> {d.vendorResponse}
                    </p>
                  )}
                  {d.adminNotes && !isOpenDispute(d.status) && <p className="t-meta mt-2">Decision note: {d.adminNotes}</p>}
                  <p className="t-meta mt-2">
                    {storeName(d.vendorId)} · <span className="font-mono text-[13px]">{d.disputeNumber}</span> · opened {formatDate(d.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-3 md:justify-end">
                  <span className="num text-[18px] font-bold">{lkr(d.amount)}</span>
                  {isOpenDispute(d.status) && (
                    <button onClick={() => setDeciding(d)} className="btn btn-dark">
                      Decide
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </LoadState>

      <Dialog
        open={!!deciding}
        onClose={() => setDeciding(null)}
        title="Decide this dispute"
        description={deciding ? `${lkr(deciding.amount)} held from ${storeName(deciding.vendorId)}` : undefined}
        footer={
          <>
            <button onClick={() => decide(false)} disabled={saving} className="btn btn-secondary">Reject claim</button>
            <button onClick={() => decide(true)} disabled={saving} className="btn btn-primary">Refund the shopper</button>
          </>
        }
      >
        <div className="space-y-4">
          <dl className="space-y-3 text-[15px]">
            <div>
              <dt className="font-bold">Refund the shopper</dt>
              <dd className="text-ink-2">The shopper gets the money back; it stays deducted from the seller&rsquo;s payout.</dd>
            </div>
            <div>
              <dt className="font-bold">Reject claim</dt>
              <dd className="text-ink-2">The held amount is released to the seller.</dd>
            </div>
          </dl>
          <div>
            <label htmlFor="notes" className="label">Note for both sides</label>
            <textarea id="notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className="input" placeholder="Why you decided this way" />
          </div>
          <ActionError message={actionError} />
        </div>
      </Dialog>
    </>
  );
}
