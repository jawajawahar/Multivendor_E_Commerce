"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { seetuApi } from "@/lib/seetu-api";
import { SeetuGroupDetail, JoinSeetuRequest, SpinResult } from "@/lib/seetu-types";
import { useStore } from "@/lib/store-context";
import { ArrowLeft, CheckCircle2, ChevronRight, Gift, Lock, ShieldCheck, Sparkles, Trophy, Users } from "lucide-react";

export default function SeetuDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { session } = useStore();
  const groupId = Number(params.id);

  const [detail, setDetail] = useState<SeetuGroupDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Join form state
  const [joining, setJoining] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [formData, setFormData] = useState<JoinSeetuRequest>({
    fullName: "",
    phone: "",
    deliveryAddress: "",
    bankAccountNumber: "",
  });

  // Spin wheel / reveal state
  const [spinning, setSpinning] = useState(false);
  const [spinResult, setSpinResult] = useState<SpinResult | null>(null);
  const [showSpinModal, setShowSpinModal] = useState(false);

  useEffect(() => {
    if (session?.fullName) {
      setFormData((prev) => ({ ...prev, fullName: session.fullName }));
    }
  }, [session]);

  const loadData = () => {
    if (!groupId) return;
    setLoading(true);
    seetuApi
      .getGroup(groupId)
      .then((data) => setDetail(data))
      .catch((err) => setError(err.message || "Could not load Seetu details"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, [groupId]);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) {
      router.push(`/login?next=/seetu/${groupId}`);
      return;
    }
    setJoining(true);
    setError(null);
    try {
      const membership = await seetuApi.joinGroup(groupId, formData);
      setShowJoinModal(false);
      // Automatically prompt the user to spin and reveal their turn!
      setShowSpinModal(true);
      loadData();
    } catch (err: any) {
      setError(err.message || "Failed to join this Seetu group.");
    } finally {
      setJoining(false);
    }
  };

  const handleSpin = async () => {
    setSpinning(true);
    try {
      // Simulate dramatic lottery spin delay
      await new Promise((r) => setTimeout(r, 1800));
      const res = await seetuApi.spinWheel(groupId);
      setSpinResult(res);
      loadData();
    } catch (err: any) {
      setError(err.message || "Failed to reveal turn number.");
    } finally {
      setSpinning(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-[1320px] mx-auto px-4 py-20 text-center text-ink-3">
        Loading Seetu scheme details...
      </div>
    );
  }

  if (error && !detail) {
    return (
      <div className="max-w-[1320px] mx-auto px-4 py-20 text-center">
        <p className="text-critical font-medium mb-4">{error}</p>
        <Link href="/seetu" className="btn btn-secondary">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to Schemes
        </Link>
      </div>
    );
  }

  if (!detail) return null;

  const { group, members, draws } = detail;
  const progress = Math.min(100, Math.round((group.enrolledCount / group.totalMembers) * 100));

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-8">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-ink-3 mb-6">
        <Link href="/seetu" className="hover:text-ink">
          Porul Seetu
        </Link>
        <ChevronRight className="w-4 h-4" />
        <span className="text-ink font-medium truncate">{group.title}</span>
      </div>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Product & Scheme Specs */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white rounded-2xl border border-line p-6 sm:p-8 shadow-xs">
            <div className="flex flex-col sm:flex-row gap-6 items-center sm:items-start mb-6">
              <div className="w-44 h-44 shrink-0 bg-paper rounded-xl p-4 flex items-center justify-center border border-line">
                {group.productImageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={group.productImageUrl}
                    alt={group.productName}
                    className="max-h-full max-w-full object-contain"
                  />
                ) : (
                  <Gift className="w-12 h-12 text-ink-4" />
                )}
              </div>
              <div className="flex-1 text-center sm:text-left">
                <span
                  className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider mb-2 ${
                    group.status === "ENROLLING"
                      ? "bg-positive/10 text-positive border border-positive/20"
                      : group.status === "ACTIVE"
                      ? "bg-brand/10 text-brand border border-brand/20"
                      : "bg-paper text-ink-3"
                  }`}
                >
                  {group.status}
                </span>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight mb-2">
                  {group.title}
                </h1>
                <p className="text-ink-2 font-medium text-sm mb-4">{group.productName}</p>

                <div className="flex items-baseline gap-2 justify-center sm:justify-start">
                  <span className="text-2xl font-extrabold text-brand">
                    ₹{group.monthlyInstallment.toLocaleString("en-IN")}
                  </span>
                  <span className="text-sm text-ink-3 font-semibold">/ month</span>
                  <span className="text-xs text-ink-4 ml-2">
                    (₹{group.productPrice.toLocaleString("en-IN")} total over {group.totalMembers} months)
                  </span>
                </div>
              </div>
            </div>

            {/* Scheme Progress & Rules */}
            <div className="bg-paper rounded-xl p-4 mb-6">
              <div className="flex justify-between items-center text-sm font-semibold mb-2">
                <span className="flex items-center gap-1.5 text-ink">
                  <Users className="w-4 h-4 text-brand" />
                  Slot Enrollment ({group.enrolledCount}/{group.totalMembers})
                </span>
                <span className="text-brand font-bold">{progress}% Filled</span>
              </div>
              <div className="w-full h-2.5 bg-line rounded-full overflow-hidden">
                <div
                  className="h-full bg-brand rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-xs text-ink-3 mt-2">
                Group starts as soon as all {group.totalMembers} slots are reserved. Monthly dispatch occurs on day{" "}
                {group.drawDayOfMonth} of each cycle.
              </p>
            </div>

            {/* Trust & Guarantee */}
            <div className="grid sm:grid-cols-2 gap-3 pt-4 border-t border-line text-xs text-ink-3">
              <div className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-positive shrink-0 mt-0.5" />
                <span>
                  <strong>100% Guaranteed Delivery:</strong> Sourced directly from verified brand vendors.
                </span>
              </div>
              <div className="flex items-start gap-2">
                <Lock className="w-4 h-4 text-brand shrink-0 mt-0.5" />
                <span>
                  <strong>Escrow Security:</strong> Funds held securely and released only upon delivery.
                </span>
              </div>
            </div>
          </div>

          {/* Turn Delivery Queue (The Golden Schedule) */}
          <div className="bg-white rounded-2xl border border-line p-6 shadow-xs">
            <h2 className="text-lg font-bold text-ink mb-1 flex items-center gap-2">
              <Trophy className="w-5 h-5 text-brand" />
              Delivery Turn Schedule (மாதாந்திர வரிசை)
            </h2>
            <p className="text-xs text-ink-3 mb-4">
              Lottery numbers determine the exact month you receive your product. Everyone gets their product!
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {Array.from({ length: group.totalMembers }, (_, idx) => {
                const turnNo = idx + 1;
                const member = members.find((m) => m.tokenNumber === turnNo);
                const draw = draws.find((d) => d.monthNumber === turnNo);

                return (
                  <div
                    key={turnNo}
                    className={`p-3 rounded-xl border flex items-center justify-between text-sm ${
                      member
                        ? "bg-brand-tint/25 border-brand/20 text-brand-ink"
                        : "bg-paper/60 border-line border-dashed text-ink-4"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-7 h-7 rounded-full bg-brand text-white text-xs font-bold flex items-center justify-center shrink-0">
                        {turnNo}
                      </span>
                      <div>
                        <div className="font-semibold text-ink text-sm">
                          {member ? member.displayName : `Turn #${turnNo} (Open Slot)`}
                        </div>
                        <div className="text-[11px] text-ink-3">
                          Receives product in: <strong>Month {turnNo}</strong>
                        </div>
                      </div>
                    </div>
                    {draw && (
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-positive/10 text-positive font-bold">
                        Delivered
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Interactive Join / Action Card */}
        <div className="lg:col-span-5 sticky top-24">
          <div className="bg-white rounded-2xl border border-line p-6 shadow-lift">
            <h3 className="text-xl font-extrabold text-ink mb-2">Reserve Your Slot</h3>
            <p className="text-sm text-ink-3 mb-6">
              Join this {group.totalMembers}-member savings circle today. You will be assigned a random turn number (1 to{" "}
              {group.totalMembers}) which determines your delivery month!
            </p>

            <div className="space-y-4 mb-6">
              <div className="flex justify-between text-sm py-2 border-b border-line">
                <span className="text-ink-3">Product Name</span>
                <span className="font-semibold text-ink">{group.productName}</span>
              </div>
              <div className="flex justify-between text-sm py-2 border-b border-line">
                <span className="text-ink-3">Monthly Commitment</span>
                <span className="font-extrabold text-brand">
                  ₹{group.monthlyInstallment.toLocaleString("en-IN")} / mo
                </span>
              </div>
              <div className="flex justify-between text-sm py-2 border-b border-line">
                <span className="text-ink-3">Total Term</span>
                <span className="font-semibold text-ink">{group.totalMembers} Months</span>
              </div>
              <div className="flex justify-between text-sm py-2 border-b border-line">
                <span className="text-ink-3">Dispatch Day</span>
                <span className="font-semibold text-ink">{group.drawDayOfMonth}th of every month</span>
              </div>
            </div>

            {group.status === "ENROLLING" ? (
              <button
                onClick={() => {
                  if (!session) {
                    router.push(`/login?next=/seetu/${groupId}`);
                  } else {
                    setShowJoinModal(true);
                  }
                }}
                className="w-full btn btn-lg bg-brand text-white hover:bg-brand-ink text-base font-bold shadow-xs"
              >
                Join This Seetu Group
              </button>
            ) : (
              <div className="text-center p-4 bg-paper rounded-xl text-sm font-semibold text-ink-3">
                This Seetu group has started and is currently in progress.
              </div>
            )}

            <div className="mt-4 text-center">
              <Link href="/seetu/mine" className="text-xs font-semibold text-brand hover:underline">
                Already joined? View your turns & dues in My Seetu &rarr;
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Join Modal */}
      {showJoinModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-panel">
            <h3 className="text-xl font-bold text-ink mb-1">Confirm Seetu Membership</h3>
            <p className="text-xs text-ink-3 mb-4">
              Please provide your delivery address for product shipment and bank account details for KYC verification.
            </p>

            {error && <div className="p-3 mb-4 rounded-lg bg-critical/10 text-critical text-xs font-semibold">{error}</div>}

            <form onSubmit={handleJoin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-ink-2 mb-1">Full Name</label>
                <input
                  required
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  className="input"
                  placeholder="Your full name"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-2 mb-1">Phone Number</label>
                <input
                  required
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="input"
                  placeholder="e.g. +91 98765 43210"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-2 mb-1">Delivery Address</label>
                <textarea
                  required
                  rows={3}
                  value={formData.deliveryAddress}
                  onChange={(e) => setFormData({ ...formData, deliveryAddress: e.target.value })}
                  className="w-full p-3 rounded-lg border border-line-strong text-sm focus:border-brand focus:outline-none"
                  placeholder="Street, City, Pincode (where the product should be delivered when your turn arrives)"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-2 mb-1">
                  Bank Account Number (Security / KYC)
                </label>
                <input
                  required
                  type="text"
                  value={formData.bankAccountNumber}
                  onChange={(e) => setFormData({ ...formData, bankAccountNumber: e.target.value })}
                  className="input"
                  placeholder="Account number or UPI ID"
                />
                <span className="text-[11px] text-ink-4 mt-1 block">
                  Ensures all members commit to paying their dues until the full group completes.
                </span>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowJoinModal(false)}
                  className="btn btn-secondary flex-1"
                  disabled={joining}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={joining}
                  className="btn btn-primary flex-1 bg-brand text-white hover:bg-brand-ink"
                >
                  {joining ? "Joining..." : "Join & Pick Turn"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Wheel Spin / Reveal Modal */}
      {showSpinModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/70 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-md w-full p-8 shadow-panel text-center relative overflow-hidden">
            <div className="w-16 h-16 rounded-full bg-brand-tint text-brand flex items-center justify-center mx-auto mb-4">
              <Sparkles className="w-8 h-8 animate-pulse" />
            </div>

            {!spinResult ? (
              <>
                <h3 className="text-2xl font-extrabold text-ink mb-2">You Are In!</h3>
                <p className="text-sm text-ink-3 mb-6">
                  Click the button below to spin the wheel and discover which month your product will be delivered!
                </p>

                <div className="py-8">
                  <div
                    className={`w-32 h-32 mx-auto rounded-full border-4 border-brand border-dashed flex items-center justify-center ${
                      spinning ? "animate-spin" : ""
                    }`}
                  >
                    <span className="text-3xl font-extrabold text-brand">?</span>
                  </div>
                </div>

                <button
                  onClick={handleSpin}
                  disabled={spinning}
                  className="btn btn-lg w-full bg-brand text-white hover:bg-brand-ink text-base font-bold shadow-lift"
                >
                  {spinning ? "Drawing Your Number..." : "Spin to Reveal Turn"}
                </button>
              </>
            ) : (
              <>
                <div className="inline-block px-3 py-1 rounded-full bg-positive/10 text-positive font-bold text-xs mb-3">
                  Turn Allocated!
                </div>
                <h3 className="text-2xl font-extrabold text-ink mb-1">Congratulations!</h3>
                <p className="text-sm text-ink-3 mb-6">Your official turn number has been drawn:</p>

                <div className="p-6 bg-brand-tint/40 rounded-2xl border border-brand/20 mb-6">
                  <div className="text-5xl font-black text-brand mb-2">Turn #{spinResult.tokenNumber}</div>
                  <div className="text-sm font-bold text-brand-ink">
                    Your product will be dispatched in Month {spinResult.tokenNumber}!
                  </div>
                </div>

                <p className="text-xs text-ink-3 leading-relaxed mb-6">
                  Remember: Even if you receive the product in early months, you must continue paying your monthly ₹
                  {group.monthlyInstallment.toLocaleString("en-IN")} installment until month {group.totalMembers} completes.
                </p>

                <div className="flex gap-3">
                  <Link href="/seetu/mine" className="btn btn-primary w-full bg-brand text-white hover:bg-brand-ink">
                    Go to My Seetu Dashboard
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
