"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { seetuApi } from "@/lib/seetu-api";
import { InstallmentView, MembershipView } from "@/lib/seetu-types";
import { useStore } from "@/lib/store-context";
import { SlipPreviewModal, SlipReviewTarget } from "@/components/seetu/SlipPreviewModal";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Eye,
  Gift,
  Trophy,
  UploadCloud,
} from "lucide-react";

function MySeetuContent() {
  const { session } = useStore();
  const searchParams = useSearchParams();
  const submittedMonth = searchParams.get("submitted");

  const [memberships, setMemberships] = useState<MembershipView[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [previewTarget, setPreviewTarget] = useState<SlipReviewTarget | null>(null);

  const loadData = () => {
    if (!session) return;
    setLoading(true);
    setLoadError(null);
    seetuApi
      .getMyMemberships()
      .then((data) => setMemberships(data || []))
      .catch((err) => setLoadError(err.message || "Failed to load your Seetu memberships."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  const openSlipPreview = (groupTitle: string, inst: InstallmentView) => {
    setPreviewTarget({
      installmentId: inst.id,
      title: `${groupTitle} · Month ${inst.monthNumber}`,
      subtitle: "Submitted Bank Transfer Slip",
      amount: inst.amount,
      bankName: inst.bankName,
      paymentReference: inst.paymentReference,
      depositDate: inst.depositDate,
      paymentNotes: inst.paymentNotes,
      slipFileName: inst.slipFileName,
      slipContentType: inst.slipContentType,
      submittedAt: inst.submittedAt,
      canModerate: false,
    });
  };

  if (!session) {
    return (
      <div className="max-w-[1320px] mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-ink mb-2">Sign in to view your Seetus</h2>
        <p className="text-sm text-ink-3 mb-6">Manage your monthly installments and track your delivery turns.</p>
        <Link href="/login?next=/seetu/mine" className="btn btn-primary bg-brand text-white hover:bg-brand-ink">
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight">My Seetu Savings & Turns</h1>
          <p className="text-sm text-ink-3 mt-1">
            Track your product delivery turn and submit bank payment slips for monthly installments.
          </p>
        </div>
        <Link href="/seetu" className="btn btn-secondary text-sm">
          Browse More Schemes <ArrowRight className="w-4 h-4 ml-1" />
        </Link>
      </div>

      {submittedMonth && (
        <div className="p-4 mb-6 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm font-semibold flex items-center gap-2.5">
          <Clock className="w-5 h-5 text-amber-600 shrink-0" />
          <span>
            Bank slip submitted for Month {submittedMonth}! Your payment will be marked Paid once an Admin verifies and approves it.
          </span>
        </div>
      )}

      {loadError && (
        <div className="p-4 mb-6 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-semibold">
          {loadError}
        </div>
      )}

      {loading ? (
        <div className="py-20 text-center text-ink-3">Loading your Seetu memberships...</div>
      ) : memberships.length === 0 ? (
        <div className="py-16 text-center bg-white rounded-2xl border border-line p-8 max-w-lg mx-auto">
          <div className="w-14 h-14 rounded-full bg-brand-tint text-brand flex items-center justify-center mx-auto mb-4">
            <Gift className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-bold text-ink mb-2">You haven&apos;t joined any Seetu yet</h3>
          <p className="text-sm text-ink-3 mb-6">
            Join a zero-interest product savings group today and take home your favorite gadgets on monthly installments.
          </p>
          <Link href="/seetu" className="btn btn-primary bg-brand text-white hover:bg-brand-ink">
            Explore Seetu Schemes
          </Link>
        </div>
      ) : (
        <div className="space-y-8">
          {memberships.map((m) => {
            const group = m.group;
            const paidCount = m.installments.filter((i) => i.status === "PAID").length;
            const pendingVerifyCount = m.installments.filter((i) => i.status === "PENDING_VERIFICATION").length;
            const totalCount = m.installments.length;
            const percentPaid = totalCount > 0 ? Math.round((paidCount / totalCount) * 100) : 0;

            return (
              <div key={m.memberId} className="bg-white rounded-2xl border border-line p-6 sm:p-8 shadow-xs">
                {/* Header Row */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-6 border-b border-line mb-6">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-xl bg-paper border border-line p-2 flex items-center justify-center shrink-0">
                      {group.productImageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={group.productImageUrl}
                          alt={group.productName}
                          className="max-h-full max-w-full object-contain"
                        />
                      ) : (
                        <Gift className="w-6 h-6 text-ink-3" />
                      )}
                    </div>
                    <div>
                      <h3 className="font-extrabold text-ink text-lg">{group.title}</h3>
                      <p className="text-sm text-ink-3">{group.productName}</p>
                    </div>
                  </div>

                  {/* Turn Badge */}
                  <div className="bg-brand-tint/60 border border-brand/20 px-4 py-2.5 rounded-xl flex items-center gap-3">
                    <Trophy className="w-5 h-5 text-brand" />
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-brand-ink block">
                        Your Allocated Turn
                      </span>
                      <span className="text-base font-black text-brand">
                        {m.tokenNumber ? `Turn #${m.tokenNumber} (Month ${m.tokenNumber})` : "Token Not Revealed Yet"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Delivery Status & Progress */}
                <div className="grid sm:grid-cols-3 gap-4 mb-8">
                  <div className="bg-paper p-4 rounded-xl">
                    <span className="text-xs text-ink-4 uppercase font-semibold block mb-1">Product Status</span>
                    {m.wonMonth ? (
                      <span className="text-sm font-bold text-positive flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" /> Dispatched in Month {m.wonMonth}!
                      </span>
                    ) : (
                      <span className="text-sm font-bold text-ink-2 flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-brand" /> Scheduled for Month {m.tokenNumber || "?"}
                      </span>
                    )}
                  </div>

                  <div className="bg-paper p-4 rounded-xl">
                    <span className="text-xs text-ink-4 uppercase font-semibold block mb-1">Monthly Installment</span>
                    <span className="text-base font-extrabold text-brand">
                      ₹{group.monthlyInstallment.toLocaleString("en-IN")}
                    </span>
                    <span className="text-xs text-ink-3"> / month</span>
                  </div>

                  <div className="bg-paper p-4 rounded-xl">
                    <span className="text-xs text-ink-4 uppercase font-semibold block mb-1">Dues Paid</span>
                    <span className="text-sm font-bold text-ink">
                      {paidCount} of {totalCount} Months ({percentPaid}%)
                    </span>
                    {pendingVerifyCount > 0 && (
                      <span className="block text-xs font-semibold text-amber-700 mt-0.5">
                        {pendingVerifyCount} awaiting admin verification
                      </span>
                    )}
                  </div>
                </div>

                {/* Installments List */}
                <div>
                  <h4 className="font-bold text-ink text-sm mb-3">Installment Payment Schedule</h4>
                  {group.status === "ENROLLING" && (
                    <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2 mb-3">
                      Payments open once all {group.totalMembers} slots in this Seetu group are filled ({group.enrolledCount}/{group.totalMembers} joined).
                    </p>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {m.installments.map((inst) => {
                      const isPaid = inst.status === "PAID";
                      const isPendingVerification = inst.status === "PENDING_VERIFICATION";
                      const isRejected = inst.status === "REJECTED";

                      return (
                        <div
                          key={inst.id}
                          className={`p-3.5 rounded-xl border flex flex-col justify-between gap-2.5 text-sm ${
                            isPaid
                              ? "bg-positive/5 border-positive/20"
                              : isPendingVerification
                              ? "bg-amber-50/60 border-amber-200"
                              : isRejected
                              ? "bg-rose-50/60 border-rose-200"
                              : "bg-white border-line"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <div className="font-bold text-ink text-xs">Month {inst.monthNumber}</div>
                              <div className="text-xs font-semibold text-brand">
                                ₹{inst.amount.toLocaleString("en-IN")}
                              </div>
                            </div>

                            {isPaid ? (
                              <span className="inline-flex items-center gap-1 text-xs font-bold text-positive">
                                <CheckCircle2 className="w-4 h-4" /> Paid
                              </span>
                            ) : isPendingVerification ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold">
                                <Clock className="w-3.5 h-3.5" /> Pending Verification
                              </span>
                            ) : isRejected ? (
                              <Link
                                href={`/seetu/mine/pay/${inst.id}`}
                                className="btn btn-sm bg-rose-600 text-white hover:bg-rose-700 text-xs inline-flex items-center gap-1"
                              >
                                <UploadCloud className="w-3.5 h-3.5" /> Resubmit Slip
                              </Link>
                            ) : group.status === "ACTIVE" ? (
                              <Link
                                href={`/seetu/mine/pay/${inst.id}`}
                                className="btn btn-sm bg-brand text-white hover:bg-brand-ink text-xs inline-flex items-center gap-1"
                              >
                                <UploadCloud className="w-3.5 h-3.5" /> Pay Now
                              </Link>
                            ) : (
                              <span className="text-[11px] font-semibold text-ink-4">Waiting to Start</span>
                            )}
                          </div>

                          {isPendingVerification && (
                            <div className="flex items-center justify-between gap-2 pt-2 border-t border-amber-200/70 text-[11px] text-amber-900">
                              <span className="truncate">
                                {inst.bankName} · {inst.paymentReference}
                              </span>
                              {inst.hasSlip && (
                                <button
                                  type="button"
                                  onClick={() => openSlipPreview(group.title, inst)}
                                  className="font-bold text-brand hover:underline inline-flex items-center gap-1 shrink-0"
                                >
                                  <Eye className="w-3 h-3" /> View Slip
                                </button>
                              )}
                            </div>
                          )}

                          {isRejected && (
                            <div className="pt-2 border-t border-rose-200/70 text-[11px] text-rose-800 flex items-start gap-1.5">
                              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                              <span>{inst.rejectionReason || "Slip rejected — please upload a valid receipt."}</span>
                            </div>
                          )}

                          {isPaid && inst.hasSlip && (
                            <div className="flex items-center justify-between gap-2 pt-2 border-t border-positive/15 text-[11px] text-ink-3">
                              <span className="truncate">
                                {inst.bankName} · {inst.paymentReference}
                              </span>
                              <button
                                type="button"
                                onClick={() => openSlipPreview(group.title, inst)}
                                className="font-semibold text-brand hover:underline inline-flex items-center gap-1 shrink-0"
                              >
                                <Eye className="w-3 h-3" /> Slip
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <SlipPreviewModal target={previewTarget} onClose={() => setPreviewTarget(null)} />
    </div>
  );
}

export default function MySeetuPage() {
  return (
    <Suspense fallback={<div className="max-w-[1320px] mx-auto px-4 py-20 text-center text-ink-3">Loading...</div>}>
      <MySeetuContent />
    </Suspense>
  );
}
