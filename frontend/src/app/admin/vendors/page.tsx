"use client";

import { useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { useAdmin } from "@/lib/console-state";
import { KYC_STATUS, STORE_STATUS } from "@/lib/labels";
import { Vendor, VendorStatus } from "@/lib/types";
import { ActionError, LoadState, PageHeader, Tabs } from "@/components/console/ConsoleShell";
import { StatusMark } from "@/components/ui/StatusMark";
import { AlertTriangle, CheckCircle2, Edit3, X, XCircle } from "lucide-react";

type Filter = "PENDING_APPROVAL" | "ACTIVE" | "OTHER";

export default function AdminSellersPage() {
  const { stores, loading, error, reload } = useAdmin();
  const [filter, setFilter] = useState<Filter>("PENDING_APPROVAL");
  const [busy, setBusy] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Local persistent reason storage
  const [reasonsMap, setReasonsMap] = useState<Record<number, string>>({});

  useEffect(() => {
    try {
      const stored = localStorage.getItem("admin_vendor_reasons");
      if (stored) {
        setReasonsMap(JSON.parse(stored));
      }
    } catch {}
  }, []);

  const saveReason = (vendorId: number, reason: string) => {
    setReasonsMap((prev) => {
      const next = { ...prev, [vendorId]: reason };
      try {
        localStorage.setItem("admin_vendor_reasons", JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const clearReason = (vendorId: number) => {
    setReasonsMap((prev) => {
      const next = { ...prev };
      delete next[vendorId];
      try {
        localStorage.setItem("admin_vendor_reasons", JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  // Reason Modal State
  const [reasonModal, setReasonModal] = useState<{
    vendor: Vendor;
    targetStatus: "SUSPENDED" | "REJECTED";
    reason: string;
  } | null>(null);

  const act = async (v: Vendor, status: VendorStatus, kyc?: string, reason?: string) => {
    setBusy(v.id);
    setActionError(null);
    try {
      if (kyc) await api.setVendorKyc(v.id, kyc);
      await api.setVendorStatus(v.id, status, reason);
      if (reason && (status === "SUSPENDED" || status === "REJECTED")) {
        saveReason(v.id, reason);
      } else if (status === "ACTIVE") {
        clearReason(v.id);
      }
      await reload();
    } catch (e) {
      setActionError(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const handleConfirmReasonModal = async () => {
    if (!reasonModal) return;
    const { vendor, targetStatus, reason } = reasonModal;
    const trimmed = reason.trim();
    if (!trimmed) {
      alert("Please provide a reason before proceeding.");
      return;
    }

    const kycStatus = targetStatus === "REJECTED" ? "REJECTED" : undefined;
    setReasonModal(null);
    await act(vendor, targetStatus, kycStatus, trimmed);
  };

  const isOther = (s: VendorStatus) => s === "SUSPENDED" || s === "REJECTED" || s === "VERIFIED";
  const shown = stores.filter((v) => (filter === "OTHER" ? isOther(v.status) : v.status === filter));

  const suspendPresets = [
    "Order fulfillment delays & cancellation rate exceeded merchant threshold",
    "Counterfeit, replica, or unauthorized brand items reported by customers",
    "Customer payment fraud or abnormal chargeback dispute rate",
    "Repeated violations of marketplace terms of service & SLA",
  ];

  const declinePresets = [
    "KYC business verification document mismatch or illegible registration",
    "Prohibited goods or unsupported product catalog category",
    "Invalid or unreachable phone number and business contact details",
    "Duplicate merchant application with an already registered tax ID",
  ];

  return (
    <>
      <PageHeader
        title="Sellers"
        description="Approve a new seller after checking their KYC documents. Only active stores appear in the shop. Suspending a store hides all its products."
      />

      <Tabs
        value={filter}
        onChange={setFilter}
        items={[
          { id: "PENDING_APPROVAL", label: "Applications", count: stores.filter((v) => v.status === "PENDING_APPROVAL").length },
          { id: "ACTIVE", label: "Active", count: stores.filter((v) => v.status === "ACTIVE").length },
          { id: "OTHER", label: "Suspended or declined", count: stores.filter((v) => isOther(v.status)).length },
        ]}
      />

      <div className="mb-4">
        <ActionError message={actionError} />
      </div>

      <LoadState loading={loading} error={error} onRetry={reload}>
        <div className="card overflow-x-auto">
          {shown.length === 0 ? (
            <p className="px-5 py-14 text-center text-ink-3">
              {filter === "PENDING_APPROVAL" ? "No applications waiting. New sellers apply from the shop's “Sell on Hashnate” page." : "No sellers in this view."}
            </p>
          ) : (
            <table className="data-table w-full">
              <thead>
                <tr>
                  <th className="w-[34%] text-left">Store</th>
                  <th className="w-[26%] text-left">Contact</th>
                  <th className="w-[12%] text-center">Commission</th>
                  <th className="w-[14%] text-left">KYC</th>
                  <th className="w-[14%] text-right pr-6">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {shown.map((v) => {
                  const storedReason = reasonsMap[v.id] || v.statusReason;
                  const fallbackReason =
                    v.status === "REJECTED"
                      ? "KYC verification documents invalid or incomplete."
                      : v.status === "SUSPENDED"
                      ? "Suspended by Administrator due to merchant SLA & compliance review."
                      : null;
                  const displayReason = storedReason || fallbackReason;

                  return (
                    <tr key={v.id}>
                      <td className="align-top py-4">
                        <p className="font-bold text-slate-900 text-[15px]">{v.storeName}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <StatusMark tone={STORE_STATUS[v.status].tone}>{STORE_STATUS[v.status].label}</StatusMark>
                          {(v.status === "SUSPENDED" || v.status === "REJECTED") && (
                            <button
                              onClick={() =>
                                setReasonModal({
                                  vendor: v,
                                  targetStatus: v.status === "REJECTED" ? "REJECTED" : "SUSPENDED",
                                  reason: displayReason || "",
                                })}
                              className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 underline flex items-center gap-1"
                              title="Update or edit reason"
                            >
                              <Edit3 className="w-3 h-3" />
                              {storedReason ? "Edit Reason" : "Update Reason"}
                            </button>
                          )}
                        </div>

                        {/* Suspension or Decline Reason Box */}
                        {(v.status === "SUSPENDED" || v.status === "REJECTED") && (
                          <div className="mt-2.5 p-3 rounded-xl bg-amber-50/90 border border-amber-200/90 text-xs text-amber-950 shadow-2xs">
                            <div className="flex items-center gap-1.5 font-bold text-[10px] uppercase tracking-wider text-amber-800 mb-0.5">
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                              <span>{v.status === "REJECTED" ? "Decline Reason" : "Suspension Reason"}</span>
                            </div>
                            <p className="font-medium leading-relaxed pl-5 text-amber-900">{displayReason}</p>
                          </div>
                        )}

                        {v.description && <p className="text-xs text-slate-500 mt-1.5 line-clamp-2 leading-relaxed">{v.description}</p>}
                      </td>
                      <td className="align-top py-4">
                        <p className="text-slate-900 font-medium text-[14px]">{v.email}</p>
                        <p className="text-xs text-slate-500 mt-0.5 num">{v.phone}</p>
                      </td>
                      <td className="align-top py-4 text-center num font-semibold text-slate-700">
                        {v.commissionPercent ? `${v.commissionPercent}%` : "—"}
                      </td>
                      <td className="align-top py-4">
                        <StatusMark tone={KYC_STATUS[v.kycStatus].tone}>{KYC_STATUS[v.kycStatus].label}</StatusMark>
                      </td>
                      <td className="align-top py-4 text-right pr-6 whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          {v.status === "PENDING_APPROVAL" && (
                            <>
                              <button
                                onClick={() => setReasonModal({ vendor: v, targetStatus: "REJECTED", reason: "" })}
                                disabled={busy === v.id}
                                className="btn btn-sm btn-danger px-3.5"
                              >
                                Decline
                              </button>
                              <button
                                onClick={() => act(v, "ACTIVE", "APPROVED")}
                                disabled={busy === v.id}
                                className="btn btn-sm btn-primary px-3.5"
                              >
                                Approve
                              </button>
                            </>
                          )}
                          {v.status === "ACTIVE" && (
                            <button
                              onClick={() => setReasonModal({ vendor: v, targetStatus: "SUSPENDED", reason: "" })}
                              disabled={busy === v.id}
                              className="btn btn-sm btn-secondary px-3.5"
                            >
                              Suspend
                            </button>
                          )}
                          {(v.status === "SUSPENDED" || v.status === "VERIFIED") && (
                            <button
                              onClick={() => act(v, "ACTIVE", "APPROVED")}
                              disabled={busy === v.id}
                              className="btn btn-sm btn-secondary px-3.5"
                            >
                              Activate
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </LoadState>

      {/* Mandatory Reason Dialog Modal */}
      {reasonModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-panel max-w-lg w-full p-6 relative">
            <button
              onClick={() => setReasonModal(null)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                  reasonModal.targetStatus === "REJECTED"
                    ? "bg-rose-50 text-rose-600 border border-rose-200"
                    : "bg-amber-50 text-amber-600 border border-amber-200"
                }`}
              >
                {reasonModal.targetStatus === "REJECTED" ? (
                  <XCircle className="w-6 h-6" />
                ) : (
                  <AlertTriangle className="w-6 h-6" />
                )}
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {reasonModal.targetStatus === "REJECTED" ? "Decline Application" : "Suspend Store Account"}
                </h3>
                <p className="text-xs text-slate-500">
                  Store: <span className="font-semibold text-slate-700">{reasonModal.vendor.storeName}</span> (
                  {reasonModal.vendor.email})
                </p>
              </div>
            </div>

            <p className="text-sm text-slate-600 mb-3">
              Please specify the reason for this action. This will be recorded in the dashboard and made visible for administrative review:
            </p>

            {/* Quick Preset Buttons */}
            <div className="mb-3">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
                Quick Preset Reasons:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(reasonModal.targetStatus === "REJECTED" ? declinePresets : suspendPresets).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setReasonModal((prev) => (prev ? { ...prev, reason: preset } : null))}
                    className="text-left text-xs px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-sky-50 hover:text-sky-800 border border-slate-200/80 transition-colors font-medium text-slate-700"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Reason Textarea */}
            <div className="mb-5">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Reason Description <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={3}
                value={reasonModal.reason}
                onChange={(e) =>
                  setReasonModal((prev) => (prev ? { ...prev, reason: e.target.value } : null))
                }
                placeholder="Type the detailed reason here..."
                className="w-full p-3 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100 transition-all resize-none"
              />
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setReasonModal(null)}
                className="btn btn-secondary text-sm px-4"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReasonModal}
                disabled={!reasonModal.reason.trim()}
                className={`btn text-sm px-5 text-white font-semibold shadow-xs disabled:opacity-50 ${
                  reasonModal.targetStatus === "REJECTED"
                    ? "bg-rose-600 hover:bg-rose-700"
                    : "bg-amber-600 hover:bg-amber-700"
                }`}
              >
                {reasonModal.targetStatus === "REJECTED" ? "Confirm Decline" : "Confirm Suspend"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
