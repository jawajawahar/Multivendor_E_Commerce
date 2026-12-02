"use client";

import { useMemo, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { useAdmin } from "@/lib/console-state";
import { SETTLEMENT_STATUS, stageOf } from "@/lib/labels";
import { lkr } from "@/lib/format";
import { Settlement } from "@/lib/types";
import { ActionError, LoadState, PageHeader, Panel } from "@/components/console/ConsoleShell";
import { Dialog } from "@/components/ui/Dialog";
import { StatusMark } from "@/components/ui/StatusMark";

export default function AdminPayoutsPage() {
  const { stores, subOrders, settlements, storeName, loading, error, reload } = useAdmin();
  const [busy, setBusy] = useState<string | null>(null);
  const [paying, setPaying] = useState<Settlement | null>(null);
  const [utr, setUtr] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);

  // Delivered sales not yet covered by a statement, per third-party seller store.
  const unbilled = useMemo(
    () =>
      stores
        .filter((v) => !v.platformOwned)
        .map((v) => {
          const delivered = subOrders.filter((o) => o.vendorId === v.id && stageOf(o.status) === "DELIVERED");
          const gross = delivered.reduce((s, o) => s + o.total, 0);
          const commission = delivered.reduce((s, o) => s + o.commission, 0);
          const billed = settlements.filter((s) => s.vendorId === v.id).reduce((s, x) => s + x.grossSales, 0);
          const ratio = gross > 0 ? Math.max(0, gross - billed) / gross : 0;
          return { vendor: v, gross: Math.max(0, gross - billed), commission: commission * ratio, packages: delivered.length };
        })
        .filter((x) => x.gross > 0.5),
    [stores, subOrders, settlements]
  );

  const run = async (key: string, fn: () => Promise<unknown>) => {
    setBusy(key);
    setActionError(null);
    try {
      await fn();
      await reload();
      return true;
    } catch (e) {
      setActionError(errorMessage(e));
      return false;
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <PageHeader
        title="Payouts"
        description="Three steps for each seller: create a statement from their delivered sales, approve it, then record the bank transfer."
      />

      <div className="mb-4">
        <ActionError message={actionError} />
      </div>

      <LoadState loading={loading} error={error} onRetry={reload}>
        <div className="space-y-6">
          <Panel title="1. Delivered sales ready for a statement" flush>
            {unbilled.length === 0 ? (
              <p className="px-5 py-8 text-ink-3 text-center">No delivered sales waiting. Statements can be created once sellers mark orders as delivered.</p>
            ) : (
              <ul className="divide-y divide-line">
                {unbilled.map((u) => (
                  <li key={u.vendor.id} className="px-5 py-4 flex flex-wrap items-center gap-4">
                    <div className="flex-1 min-w-[200px]">
                      <p className="font-bold">{u.vendor.storeName}</p>
                      <p className="t-meta num">
                        {lkr(u.gross)} delivered · {lkr(u.commission)} commission
                      </p>
                    </div>
                    <button
                      onClick={() =>
                        run(`gen-${u.vendor.id}`, () =>
                          api.generateSettlement({ vendorId: u.vendor.id, grossSales: Math.round(u.gross * 100) / 100, commission: Math.round(u.commission * 100) / 100, shipping: 0, refunds: 0 })
                        )
                      }
                      disabled={busy === `gen-${u.vendor.id}`}
                      className="btn btn-sm btn-dark"
                    >
                      Create statement
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <section>
            <h2 className="font-sans text-[16px] font-bold mb-3">2–3. Statements</h2>
            <div className="card overflow-x-auto">
              {settlements.length === 0 ? (
                <p className="px-5 py-12 text-center text-ink-3">No statements yet.</p>
              ) : (
                <table className="data-table min-w-[900px]">
                  <thead>
                    <tr>
                      <th>Seller</th>
                      <th className="text-right">Sales</th>
                      <th className="text-right">Commission</th>
                      <th className="text-right">Pay out</th>
                      <th>Status</th>
                      <th className="text-right"><span className="sr-only">Action</span></th>
                    </tr>
                  </thead>
                  <tbody className="num">
                    {settlements.map((s) => (
                      <tr key={s.id}>
                        <td>
                          <p className="font-bold">{storeName(s.vendorId)}</p>
                          <p className="font-mono text-[12.5px] text-ink-3 mt-0.5">{s.statementNumber}</p>
                        </td>
                        <td className="text-right">{lkr(s.grossSales)}</td>
                        <td className="text-right text-ink-2">{lkr(s.commission)}</td>
                        <td className="text-right font-bold">{lkr(s.netPayout)}</td>
                        <td>
                          <StatusMark tone={SETTLEMENT_STATUS[s.status].tone}>{SETTLEMENT_STATUS[s.status].label}</StatusMark>
                          {s.bankReference && <p className="text-[12.5px] text-ink-3 mt-1 font-mono">{s.bankReference}</p>}
                        </td>
                        <td className="text-right">
                          {s.status === "STATEMENT_GENERATED" && (
                            <button onClick={() => run(`ap-${s.id}`, () => api.approveSettlement(s.id))} disabled={busy === `ap-${s.id}`} className="btn btn-sm btn-dark">
                              Approve
                            </button>
                          )}
                          {s.status === "FINANCE_APPROVED" && (
                            <button onClick={() => setPaying(s)} className="btn btn-sm btn-primary">
                              Record transfer
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        </div>
      </LoadState>

      <Dialog
        open={!!paying}
        onClose={() => setPaying(null)}
        title="Record bank transfer"
        description={paying ? `${lkr(paying.netPayout)} to ${storeName(paying.vendorId)}` : undefined}
        footer={
          <>
            <button type="button" onClick={() => setPaying(null)} className="btn btn-secondary">Cancel</button>
            <button form="pay" type="submit" disabled={!utr.trim() || busy === "pay"} className="btn btn-primary">Mark as paid</button>
          </>
        }
      >
        <form
          id="pay"
          onSubmit={(e) => {
            e.preventDefault();
            if (!paying) return;
            const id = paying.id;
            run("pay", () => api.paySettlement(id, utr.trim())).then((ok) => {
              if (!ok) return;
              setPaying(null);
              setUtr("");
            });
          }}
        >
          <label htmlFor="utr" className="label">UTR reference</label>
          <input id="utr" required value={utr} onChange={(e) => setUtr(e.target.value)} placeholder="UTR-20261031-HDFC-0000" className="input font-mono" autoFocus />
          <p className="hint">From your bank&rsquo;s transfer confirmation. The seller sees it on their payouts page.</p>
        </form>
      </Dialog>
    </>
  );
}
