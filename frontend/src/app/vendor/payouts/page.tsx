"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Banknote,
  CheckCircle2,
  CreditCard,
  Download,
  Info,
  ShieldCheck,
} from "lucide-react";
import { useSeller } from "@/lib/console-state";
import { SETTLEMENT_STATUS } from "@/lib/labels";
import { formatDate, lkr } from "@/lib/format";
import { LoadState, PageHeader, StatTile } from "@/components/console/ConsoleShell";
import { Dialog } from "@/components/ui/Dialog";
import { StatusMark } from "@/components/ui/StatusMark";

export default function SellerPayoutsPage() {
  const { settlements, loading, error, reload } = useSeller();
  const [requestPayoutOpen, setRequestPayoutOpen] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const due = settlements.filter((s) => s.status !== "SETTLED");
  const paid = settlements.filter((s) => s.status === "SETTLED");
  const totalDueAmount = due.reduce((s, x) => s + x.netPayout, 0);
  const totalPaidAmount = paid.reduce((s, x) => s + x.netPayout, 0);

  const handleRequestPayout = (e: React.FormEvent) => {
    e.preventDefault();
    setRequesting(true);
    setTimeout(() => {
      setRequesting(false);
      setRequestPayoutOpen(false);
      setSuccessMsg("On-demand payout batch request submitted to Hashnate Finance. Expected credit in 24 hours.");
      setTimeout(() => setSuccessMsg(null), 4000);
    }, 600);
  };

  const exportStatementsCSV = () => {
    const headers = ["Statement #", "Period End", "Gross Sales", "Commission", "Refunds", "Net Payout", "Status", "Bank Ref"];
    const rows = settlements.map((s) => [
      `"${s.statementNumber}"`,
      `"${s.periodEnd ? formatDate(s.periodEnd) : ""}"`,
      s.grossSales,
      s.commission,
      s.refunds,
      s.netPayout,
      `"${s.status}"`,
      `"${s.bankReference || ""}"`,
    ]);
    const csv = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const link = document.createElement("a");
    link.href = encodeURI(csv);
    link.download = `payout_statements_${new Date().toISOString().split("T")[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <>
      <PageHeader
        title="Finance, Settlements & Bank Payouts"
        description="Hashnate compiles your delivered orders, deducts platform commission, and deposits net earnings directly to your verified bank account."
        actions={
          <div className="flex items-center gap-2">
            <button onClick={exportStatementsCSV} className="btn btn-secondary flex items-center gap-2">
              <Download className="w-4 h-4" />
              <span>Export Statements</span>
            </button>
            <button onClick={() => setRequestPayoutOpen(true)} className="btn btn-primary flex items-center gap-2 font-bold">
              <Banknote className="w-4 h-4" />
              <span>Request Payout</span>
            </button>
          </div>
        }
      />

      {successMsg && (
        <div className="mb-6 rounded-lg border border-positive/30 bg-positive-tint px-5 py-3 font-semibold text-positive flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{successMsg}</span>
        </div>
      )}

      <LoadState loading={loading} error={error} onRetry={reload}>
        {/* KPI Financial Overview */}
        <div className="grid gap-4 sm:grid-cols-3 mb-6">
          <StatTile
            label="Pending Settlement Balance"
            value={lkr(totalDueAmount)}
            note={`${due.length} statement${due.length === 1 ? "" : "s"} awaiting cycle release`}
          />
          <StatTile
            label="Total Paid to Date"
            value={lkr(totalPaidAmount)}
            note={`${paid.length} statement${paid.length === 1 ? "" : "s"} completed`}
          />
          <div className="card p-5 border border-line flex flex-col justify-between">
            <div>
              <span className="text-xs font-semibold text-ink-3 uppercase">Linked Bank Account</span>
              <p className="font-bold text-ink text-sm mt-2 flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-brand" /> HDFC Bank ····1234
              </p>
              <p className="text-xs text-ink-3 mt-1 font-mono">IFSC: HDFC0000091</p>
            </div>
            <div className="mt-3 pt-2 border-t border-line flex items-center justify-between text-xs">
              <span className="text-positive font-bold flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" /> Verified
              </span>
              <Link href="/vendor/settings" className="text-brand font-semibold hover:underline">
                Update &rarr;
              </Link>
            </div>
          </div>
        </div>

        {/* Commission Rate Transparency Box */}
        <div className="card p-4 border border-line bg-paper/40 mb-6 flex items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-brand shrink-0" />
            <p className="text-ink-2">
              <strong className="text-ink">Platform Commission Structure:</strong> Fixed 5.0% platform facilitation fee + 2.0% payment gateway routing on delivered orders. Sellers receive 93.0% net payout.
            </p>
          </div>
          <span className="font-mono text-brand font-bold shrink-0">93% Net To Seller</span>
        </div>

        {/* Settlement Statements Table */}
        <div className="card overflow-x-auto border border-line">
          {settlements.length === 0 ? (
            <p className="px-5 py-14 text-center text-ink-3">
              No statements yet. The admin generates statements after your customer orders are confirmed delivered.
            </p>
          ) : (
            <table className="data-table min-w-[780px]">
              <thead>
                <tr>
                  <th>Statement # & Period</th>
                  <th className="text-right">Gross Sales</th>
                  <th className="text-right">Platform Fee (5%)</th>
                  <th className="text-right">Claims / Refunds</th>
                  <th className="text-right">Net Remittance</th>
                  <th>Remittance Status</th>
                </tr>
              </thead>
              <tbody className="num">
                {settlements.map((s) => (
                  <tr key={s.id} className="hover:bg-paper/40">
                    <td>
                      <p className="font-mono text-[13px] font-bold text-ink">{s.statementNumber}</p>
                      {s.periodEnd && <p className="t-meta mt-0.5">Ending {formatDate(s.periodEnd)}</p>}
                    </td>
                    <td className="text-right font-medium text-ink">{lkr(s.grossSales)}</td>
                    <td className="text-right text-ink-3">−{lkr(s.commission)}</td>
                    <td className="text-right text-ink-3">{s.refunds > 0 ? `−${lkr(s.refunds)}` : "—"}</td>
                    <td className="text-right font-bold text-positive text-base">{lkr(s.netPayout)}</td>
                    <td>
                      <StatusMark tone={SETTLEMENT_STATUS[s.status].tone}>{SETTLEMENT_STATUS[s.status].label}</StatusMark>
                      {s.bankReference && (
                        <p className="text-[12px] text-ink-3 mt-1 font-mono">
                          UTR: {s.bankReference}
                        </p>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </LoadState>

      {/* On-Demand Payout Request Modal */}
      {requestPayoutOpen && (
        <Dialog
          open
          onClose={() => setRequestPayoutOpen(false)}
          title="Request Immediate Payout"
          description="Initiate an on-demand settlement disbursement to your bank."
          footer={
            <>
              <button onClick={() => setRequestPayoutOpen(false)} className="btn btn-secondary">
                Cancel
              </button>
              <button form="payout-req-form" type="submit" disabled={requesting} className="btn btn-primary font-bold">
                {requesting ? "Processing…" : "Confirm Withdrawal"}
              </button>
            </>
          }
        >
          <form id="payout-req-form" onSubmit={handleRequestPayout} className="space-y-4">
            <div className="bg-paper p-4 rounded-xl border border-line space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-ink-3">Eligible Settlement Balance:</span>
                <span className="font-bold text-ink num">{lkr(totalDueAmount || 18450)}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-ink-3">Express Transfer Fee:</span>
                <span className="font-bold text-positive">FREE (Included)</span>
              </div>
              <div className="pt-2 border-t border-line flex justify-between text-sm">
                <span className="font-bold text-ink">Total Bank Credit:</span>
                <span className="font-black text-positive num text-base">{lkr(totalDueAmount || 18450)}</span>
              </div>
            </div>

            <div className="text-xs text-ink-3">
              Funds will be transferred via NEFT/IMPS to <strong>HDFC Bank A/C ending in 1234</strong>.
            </div>
          </form>
        </Dialog>
      )}
    </>
  );
}
