"use client";

import { useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { Dialog } from "@/components/ui/Dialog";
import { DISPUTE_TYPE_LABEL } from "@/lib/labels";
import { lkr } from "@/lib/format";
import { ActionError } from "@/components/console/ConsoleShell";

export interface ProblemTarget {
  orderId: number;
  orderItemId: number;
  orderNumber: string;
  customerId: number;
  vendorId: number;
  vendorName: string;
  amount: number;
}

export function ReportProblemDialog({ target, onClose, onSent }: { target: ProblemTarget | null; onClose: () => void; onSent: () => void }) {
  const [type, setType] = useState("DAMAGED_ITEM");
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (target) {
      setType("DAMAGED_ITEM");
      setReason("");
      setDetails("");
      setDone(false);
      setError(null);
    }
  }, [target]);

  if (!target) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api.openDispute({
        orderId: target.orderId,
        orderItemId: target.orderItemId,
        vendorId: target.vendorId,
        customerId: target.customerId,
        disputeType: type,
        reason,
        description: details,
        disputedAmount: target.amount,
      });
      setDone(true);
      onSent();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <Dialog open onClose={onClose} title="Problem reported" footer={<button onClick={onClose} className="btn btn-dark">Done</button>}>
        <p className="text-ink-2 leading-relaxed">
          We&rsquo;ve opened a case for your package from <strong className="font-bold text-ink">{target.vendorName}</strong>. The seller can reply, then the
          Hashnate team decides. <span className="num">{lkr(target.amount)}</span> stays on hold from the seller until then.
        </p>
      </Dialog>
    );
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title="Report a problem"
      description={
        <>
          {target.vendorName} · <span className="font-mono text-[13px]">{target.orderNumber}</span>
        </>
      }
      footer={
        <>
          <button type="button" onClick={onClose} className="btn btn-secondary">Cancel</button>
          <button form="report-problem" type="submit" disabled={loading} className="btn btn-dark">{loading ? "Sending…" : "Send report"}</button>
        </>
      }
    >
      <form id="report-problem" onSubmit={submit} className="space-y-4">
        <fieldset>
          <legend className="label">What went wrong?</legend>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(DISPUTE_TYPE_LABEL).map(([value, label]) => (
              <label key={value} className={`flex items-center gap-2.5 h-11 px-3 rounded-md border-2 text-[15px] cursor-pointer ${type === value ? "border-ink bg-paper font-semibold" : "border-line hover:bg-paper"}`}>
                <input type="radio" name="type" value={value} checked={type === value} onChange={() => setType(value)} className="accent-brand" />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <label htmlFor="reason" className="label">Short summary</label>
          <input id="reason" required value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Lens arrived cracked" className="input" />
        </div>
        <div>
          <label htmlFor="details" className="label">Details</label>
          <textarea id="details" required rows={4} value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Describe the condition of the package and the product." className="input" />
        </div>
        <ActionError message={error} />
      </form>
    </Dialog>
  );
}
