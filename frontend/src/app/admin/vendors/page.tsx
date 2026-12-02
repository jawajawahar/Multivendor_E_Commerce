"use client";

import { useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { useAdmin } from "@/lib/console-state";
import { KYC_STATUS, STORE_STATUS } from "@/lib/labels";
import { Vendor, VendorStatus, Product } from "@/lib/types";
import { ActionError, LoadState, PageHeader, Tabs } from "@/components/console/ConsoleShell";
import { StatusMark } from "@/components/ui/StatusMark";
import { AlertTriangle, Ban, CheckCircle2, Clock, Edit3, X, XCircle } from "lucide-react";

type Filter = "PENDING_APPROVAL" | "ACTIVE" | "OTHER";

export default function AdminSellersPage() {
  const { stores, loading, error, reload } = useAdmin();
  const [filter, setFilter] = useState<Filter>("PENDING_APPROVAL");
  const [busy, setBusy] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [productsByVendor, setProductsByVendor] = useState<Record<number, Product[]>>({});

  useEffect(() => {
    if (stores.length === 0) return;
    let cancelled = false;
    Promise.all(
      stores.map(async (v) => {
        const items = await api.vendorProducts(v.id).catch(() => [] as Product[]);
        return [v.id, items] as const;
      })
    ).then((entries) => {
      if (!cancelled) {
        setProductsByVendor(Object.fromEntries(entries));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [stores]);

  // Local persistent reason storage
  const [reasonsMap, setReasonsMap] = useState<Record<number, string>>({});

  useEffect(() => {
    try {
      const stored = localStorage.getItem("admin_vendor_reasons");
      if (stored) {
        setReasonsMap(JSON.parse(stored));
      }
    } catch { }
  }, []);

  const saveReason = (vendorId: number, reason: string) => {
    setReasonsMap((prev) => {
      const next = { ...prev, [vendorId]: reason };
      try {
        localStorage.setItem("admin_vendor_reasons", JSON.stringify(next));
      } catch { }
      return next;
    });
  };

  const clearReason = (vendorId: number) => {
    setReasonsMap((prev) => {
      const next = { ...prev };
      delete next[vendorId];
      try {
        localStorage.setItem("admin_vendor_reasons", JSON.stringify(next));
      } catch { }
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
                  <th className="w-[18%] text-left">Store</th>
                  <th className="w-[18%] text-left">Email</th>
                  <th className="w-[13%] text-left">Phone</th>
                  <th className="w-[22%] text-left">Items Sold</th>
                  <th className="w-[9%] text-center">Commission</th>
                  <th className="w-[10%] text-left">Status</th>
                  <th className="w-[10%] text-right pr-6">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3FA]">
                {shown.map((v) => {
                  const vendorItems = productsByVendor[v.id] ?? [];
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
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-bold text-[#0D2459] text-[15px]">{v.storeName}</p>
                          {v.platformOwned && (
                            <span className="text-[10.5px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-600 text-white">
                              Official
                            </span>
                          )}
                        </div>
                        {(v.status === "SUSPENDED" || v.status === "REJECTED") && (
                          <>
                            <button
                              onClick={() =>
                                setReasonModal({
                                  vendor: v,
                                  targetStatus: v.status === "REJECTED" ? "REJECTED" : "SUSPENDED",
                                  reason: displayReason || "",
                                })}
                              className="mt-1 text-[11px] font-semibold text-[#64748B] hover:text-[#1A3870] underline inline-flex items-center gap-1"
                              title="Update or edit reason"
                            >
                              <Edit3 className="w-3 h-3" />
                              {storedReason ? "Edit Reason" : "Update Reason"}
                            </button>
                            <div className="mt-2 p-2.5 rounded-lg bg-amber-50/90 border border-amber-200/90 text-xs text-amber-950">
                              <div className="flex items-center gap-1.5 font-bold text-[10px] uppercase tracking-wider text-amber-800 mb-0.5">
                                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                <span>{v.status === "REJECTED" ? "Decline Reason" : "Suspension Reason"}</span>
                              </div>
                              <p className="font-medium leading-relaxed pl-5 text-amber-900">{displayReason}</p>
                            </div>
                          </>
                        )}
                      </td>
                      <td className="align-top py-4">
                        <p className="text-[#0D2459] font-medium text-[13.5px] break-all">{v.email || "—"}</p>
                      </td>
                      <td className="align-top py-4 whitespace-nowrap">
                        <p className="text-[13.5px] font-medium text-[#0D2459] num">{v.phone || "—"}</p>
                      </td>
                      <td className="align-top py-4">
                        {vendorItems.length > 0 ? (
                          <div className="space-y-1">
                            <p className="text-[12.5px] font-semibold text-[#0D2459]">
                              {vendorItems.length} {vendorItems.length === 1 ? "product" : "products"}
                            </p>
                            <p className="text-xs text-[#64748B] line-clamp-2 leading-relaxed">
                              {vendorItems.map((p) => p.name).join(", ")}
                            </p>
                          </div>
                        ) : (
                          <p className="text-xs text-[#64748B] leading-relaxed">
                            {v.description || "No products listed yet"}
                          </p>
                        )}
                      </td>
                      <td className="align-top py-4 text-center num font-semibold text-[#2D4E8A]">
                        {v.platformOwned ? "0% (Direct)" : v.commissionPercent ? `${v.commissionPercent}%` : "—"}
                      </td>
                      <td className="align-top py-4 whitespace-nowrap">
                        {v.status === "ACTIVE" ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            <span>Approved</span>
                          </span>
                        ) : v.status === "PENDING_APPROVAL" ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                            <Clock className="w-4 h-4 shrink-0" />
                            <span>Pending</span>
                          </span>
                        ) : v.status === "REJECTED" ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600">
                            <XCircle className="w-4 h-4 shrink-0" />
                            <span>Rejected</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600">
                            <Ban className="w-4 h-4 shrink-0" />
                            <span>Suspended</span>
                          </span>
                        )}
                      </td>
                      <td className="align-top py-4 text-right pr-6 whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          {v.platformOwned ? (
                            <span className="text-xs font-semibold text-emerald-700">Platform Owned</span>
                          ) : (
                            <>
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
                            </>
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
        <div className="fixed inset-0 bg-[#0D2459]/70 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl border border-[#DCE6F5] shadow-panel max-w-lg w-full p-6 relative">
            <button
              onClick={() => setReasonModal(null)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-[#8FA5C0] hover:text-[#526586] hover:bg-[#EEF3FA] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${reasonModal.targetStatus === "REJECTED"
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
                <h3 className="text-lg font-bold text-[#0D2459]">
                  {reasonModal.targetStatus === "REJECTED" ? "Decline Application" : "Suspend Store Account"}
                </h3>
                <p className="text-xs text-[#64748B]">
                  Store: <span className="font-semibold text-[#2D4E8A]">{reasonModal.vendor.storeName}</span> (
                  {reasonModal.vendor.email})
                </p>
              </div>
            </div>

            <p className="text-sm text-[#526586] mb-3">
              Please specify the reason for this action. This will be recorded in the dashboard and made visible for administrative review:
            </p>

            {/* Quick Preset Buttons */}
            <div className="mb-3">
              <span className="text-[11px] font-bold text-[#8FA5C0] uppercase tracking-wider block mb-1.5">
                Quick Preset Reasons:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(reasonModal.targetStatus === "REJECTED" ? declinePresets : suspendPresets).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setReasonModal((prev) => (prev ? { ...prev, reason: preset } : null))}
                    className="text-left text-xs px-2.5 py-1.5 rounded-lg bg-[#F7FAFE] hover:bg-[#EAF2FF] hover:text-[#1B6CF2] border border-[#DCE6F5]/80 transition-colors font-medium text-[#2D4E8A]"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Reason Textarea */}
            <div className="mb-5">
              <label className="block text-xs font-bold text-[#2D4E8A] mb-1">
                Reason Description <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={3}
                value={reasonModal.reason}
                onChange={(e) =>
                  setReasonModal((prev) => (prev ? { ...prev, reason: e.target.value } : null))
                }
                placeholder="Type the detailed reason here..."
                className="w-full p-3 rounded-xl border border-[#DCE6F5] text-sm text-[#0D2459] focus:outline-none focus:border-[#1B6CF2] focus:ring-2 focus:ring-[#1B6CF2]/15 transition-all resize-none"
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
                className={`btn text-sm px-5 text-white font-semibold shadow-xs disabled:opacity-50 ${reasonModal.targetStatus === "REJECTED"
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
