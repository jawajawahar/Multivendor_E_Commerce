"use client";

import { useEffect, useState } from "react";
import { seetuApi } from "@/lib/seetu-api";
import { CheckCircle2, ExternalLink, FileText, X, XCircle } from "lucide-react";

export interface SlipReviewTarget {
  installmentId: number;
  title: string;
  subtitle?: string;
  amount: number;
  bankName: string | null;
  paymentReference: string | null;
  depositDate: string | null;
  paymentNotes: string | null;
  slipFileName: string | null;
  slipContentType: string | null;
  submittedAt: string | null;
  canModerate?: boolean;
}

export function SlipPreviewModal({
  target,
  onClose,
  onApprove,
  onReject,
  busy,
}: {
  target: SlipReviewTarget | null;
  onClose: () => void;
  onApprove?: (installmentId: number) => Promise<void>;
  onReject?: (installmentId: number, reason: string) => Promise<void>;
  busy?: boolean;
}) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [contentType, setContentType] = useState<string>("");
  const [loadingSlip, setLoadingSlip] = useState(false);
  const [slipError, setSlipError] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  useEffect(() => {
    if (!target) return;
    let active = true;
    let objectUrl: string | null = null;
    setLoadingSlip(true);
    setSlipError(null);
    setBlobUrl(null);
    setRejecting(false);
    setRejectReason("");

    seetuApi
      .fetchSlipBlobUrl(target.installmentId)
      .then((res) => {
        if (!active) {
          URL.revokeObjectURL(res.url);
          return;
        }
        objectUrl = res.url;
        setBlobUrl(res.url);
        setContentType(res.contentType || target.slipContentType || "");
      })
      .catch((err) => {
        if (active) setSlipError(err.message || "Unable to load payment slip");
      })
      .finally(() => {
        if (active) setLoadingSlip(false);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [target]);

  if (!target) return null;

  const isPdf = contentType.toLowerCase().includes("pdf") || target.slipFileName?.toLowerCase().endsWith(".pdf");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[92vh] flex flex-col shadow-panel overflow-hidden">
        <div className="px-6 py-4 border-b border-line flex items-start justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-ink">{target.title}</h3>
            {target.subtitle && <p className="text-xs text-ink-3 mt-0.5">{target.subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-ink-3 hover:text-ink hover:bg-paper transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {/* Payment Details Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-paper/60 border border-line rounded-xl p-4 text-xs">
            <div>
              <span className="text-ink-4 uppercase font-bold block text-[10px]">Amount</span>
              <span className="font-extrabold text-ink text-sm">₹{target.amount.toLocaleString("en-IN")}</span>
            </div>
            <div>
              <span className="text-ink-4 uppercase font-bold block text-[10px]">Bank Paid</span>
              <span className="font-bold text-ink">{target.bankName || "—"}</span>
            </div>
            <div>
              <span className="text-ink-4 uppercase font-bold block text-[10px]">Slip / Reference No</span>
              <span className="font-mono font-bold text-ink">{target.paymentReference || "—"}</span>
            </div>
            <div>
              <span className="text-ink-4 uppercase font-bold block text-[10px]">Deposit Date</span>
              <span className="font-semibold text-ink">{target.depositDate || "—"}</span>
            </div>
            <div>
              <span className="text-ink-4 uppercase font-bold block text-[10px]">Submitted At</span>
              <span className="font-semibold text-ink">
                {target.submittedAt ? new Date(target.submittedAt).toLocaleString("en-GB") : "—"}
              </span>
            </div>
            <div>
              <span className="text-ink-4 uppercase font-bold block text-[10px]">File Name</span>
              <span className="font-mono text-ink-2 truncate block">{target.slipFileName || "—"}</span>
            </div>
            {target.paymentNotes && (
              <div className="col-span-2 sm:col-span-3 pt-2 border-t border-line">
                <span className="text-ink-4 uppercase font-bold block text-[10px]">Member Notes</span>
                <span className="text-ink-2">{target.paymentNotes}</span>
              </div>
            )}
          </div>

          {/* Slip Preview */}
          <div className="border border-line rounded-xl bg-paper/40 p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-ink-3">Uploaded Bank Slip</span>
              {blobUrl && (
                <a
                  href={blobUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-semibold text-brand hover:underline inline-flex items-center gap-1"
                >
                  Open Full File <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>

            {loadingSlip ? (
              <div className="py-14 text-center text-sm text-ink-3">Loading bank slip...</div>
            ) : slipError ? (
              <div className="py-10 text-center text-sm text-critical">{slipError}</div>
            ) : blobUrl ? (
              isPdf ? (
                <div className="space-y-3">
                  <iframe src={blobUrl} title="Bank Slip PDF" className="w-full h-80 rounded-lg border border-line bg-white" />
                  <div className="flex items-center gap-2 text-xs text-ink-3">
                    <FileText className="w-4 h-4 text-brand" />
                    <span>{target.slipFileName}</span>
                  </div>
                </div>
              ) : (
                <div className="flex justify-center bg-white rounded-lg border border-line p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={blobUrl} alt="Uploaded bank slip" className="max-h-96 w-auto object-contain rounded" />
                </div>
              )
            ) : null}
          </div>

          {/* Rejection Reason Input */}
          {target.canModerate && rejecting && (
            <div className="p-4 rounded-xl border border-rose-200 bg-rose-50/70 space-y-2.5">
              <label className="block text-xs font-bold text-rose-900">
                Reason for Rejecting Slip (visible to member)
              </label>
              <textarea
                rows={2}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="e.g. Slip image is blurry, or reference number does not match bank statement."
                className="input bg-white text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejecting(false)}
                  className="btn btn-secondary btn-sm text-xs"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busy || !rejectReason.trim()}
                  onClick={() => onReject?.(target.installmentId, rejectReason.trim())}
                  className="btn btn-danger btn-sm text-xs"
                >
                  {busy ? "Rejecting…" : "Confirm Reject"}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-line bg-paper/50 flex flex-wrap justify-between items-center gap-3">
          <button type="button" onClick={onClose} className="btn btn-secondary text-sm">
            Close
          </button>

          {target.canModerate && !rejecting && (
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={() => setRejecting(true)}
                className="btn btn-danger text-sm inline-flex items-center gap-1.5"
              >
                <XCircle className="w-4 h-4" />
                Reject Slip
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => onApprove?.(target.installmentId)}
                className="btn btn-primary bg-emerald-600 hover:bg-emerald-700 text-white text-sm inline-flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                {busy ? "Approving…" : "Verify & Approve"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
