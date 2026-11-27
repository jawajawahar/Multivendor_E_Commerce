"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { seetuApi } from "@/lib/seetu-api";
import { MembershipView } from "@/lib/seetu-types";
import { useStore } from "@/lib/store-context";
import { ArrowRight, CheckCircle2, Clock, CreditCard, Gift, Sparkles, Trophy } from "lucide-react";

export default function MySeetuPage() {
  const { session } = useStore();
  const [memberships, setMemberships] = useState<MembershipView[]>([]);
  const [loading, setLoading] = useState(true);
  const [payingId, setPayingId] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const loadData = () => {
    if (!session) return;
    setLoading(true);
    seetuApi
      .getMyMemberships()
      .then((data) => setMemberships(data || []))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, [session]);

  const handlePay = async (installmentId: number) => {
    setPayingId(installmentId);
    setMessage(null);
    try {
      await seetuApi.payInstallmentOnline(installmentId);
      setMessage("Installment successfully paid!");
      loadData();
    } catch (err: any) {
      alert(err.message || "Failed to process payment");
    } finally {
      setPayingId(null);
    }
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
          <p className="text-sm text-ink-3 mt-1">Track your product delivery turn and pay monthly installments.</p>
        </div>
        <Link href="/seetu" className="btn btn-secondary text-sm">
          Browse More Schemes <ArrowRight className="w-4 h-4 ml-1" />
        </Link>
      </div>

      {message && (
        <div className="p-4 mb-6 rounded-xl bg-positive/10 border border-positive/20 text-positive text-sm font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5" />
          {message}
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
            const totalCount = m.installments.length;
            const percentPaid = Math.round((paidCount / totalCount) * 100);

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
                  </div>
                </div>

                {/* Installments List */}
                <div>
                  <h4 className="font-bold text-ink text-sm mb-3">Installment Payment Schedule</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {m.installments.map((inst) => (
                      <div
                        key={inst.id}
                        className={`p-3.5 rounded-xl border flex items-center justify-between text-sm ${
                          inst.status === "PAID"
                            ? "bg-positive/5 border-positive/20 text-positive"
                            : "bg-white border-line text-ink"
                        }`}
                      >
                        <div>
                          <div className="font-bold text-ink text-xs">Month {inst.monthNumber}</div>
                          <div className="text-xs font-semibold text-brand">
                            ₹{inst.amount.toLocaleString("en-IN")}
                          </div>
                        </div>

                        {inst.status === "PAID" ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-positive">
                            <CheckCircle2 className="w-4 h-4" /> Paid
                          </span>
                        ) : (
                          <button
                            onClick={() => handlePay(inst.id)}
                            disabled={payingId === inst.id}
                            className="btn btn-sm bg-brand text-white hover:bg-brand-ink text-xs"
                          >
                            <CreditCard className="w-3.5 h-3.5 mr-1" />
                            {payingId === inst.id ? "Paying..." : "Pay Now"}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
