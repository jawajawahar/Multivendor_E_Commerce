"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, Check, CreditCard, Landmark, Plus, Smartphone, Wallet } from "lucide-react";
import { useStore } from "@/lib/store-context";
import { formatDate, lkr } from "@/lib/format";

interface WalletTx {
  id: string;
  type: "CREDIT" | "DEBIT";
  amount: number;
  title: string;
  reference?: string;
  createdAt: string;
}

const QUICK_AMOUNTS = [1000, 2500, 5000, 10000];
const METHODS = [
  { id: "CARD", label: "Card", icon: CreditCard },
  { id: "BANK", label: "Bank Transfer", icon: Landmark },
  { id: "UPI", label: "Instant Pay", icon: Smartphone },
];

export default function WalletPage() {
  const { session } = useStore();
  const [balance, setBalance] = useState(0);
  const [transactions, setTransactions] = useState<WalletTx[]>([]);
  const [loading, setLoading] = useState(true);
  const [amountInput, setAmountInput] = useState("2500");
  const [method, setMethod] = useState("CARD");
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadWallet = useCallback(async () => {
    if (!session) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/wallet?userId=${session.userId}`, { cache: "no-store" });
      const json = await res.json();
      if (json?.data) {
        setBalance(Number(json.data.balance ?? 0));
        setTransactions(Array.isArray(json.data.transactions) ? json.data.transactions : []);
      }
    } catch {
      setError("Could not load wallet details.");
    } finally {
      setLoading(false);
    }
  }, [session]);

  useEffect(() => {
    loadWallet();
  }, [loadWallet]);

  const handleTopUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    const amt = Number(amountInput);
    if (!Number.isFinite(amt) || amt <= 0) {
      setError("Enter a valid positive amount.");
      return;
    }
    setSubmitting(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/wallet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: session.userId,
          action: "TOPUP",
          amount: amt,
          title: `Wallet Top-Up (${method})`,
          reference: `TOPUP-${Date.now().toString().slice(-6)}`,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || "Top-up failed");
      setBalance(Number(json.data.balance ?? 0));
      setTransactions(Array.isArray(json.data.transactions) ? json.data.transactions : []);
      setNotice(`${lkr(amt)} added to your store wallet.`);
    } catch (err: any) {
      setError(err?.message || "Top-up failed.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!session) {
    return (
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-24 text-center">
        <div className="w-12 h-12 rounded-full bg-paper border border-line flex items-center justify-center mx-auto text-ink-3">
          <Wallet className="w-5 h-5" />
        </div>
        <h1 className="t-page mt-4">Sign in to view your Wallet</h1>
        <p className="t-lead mt-2">Manage your store credit, refunds, and instant checkout balance.</p>
        <Link href="/login?next=/wallet" className="btn btn-dark mt-6 inline-flex">
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-10 pb-20">
      <div className="pb-6 border-b border-line flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Store Credit</p>
          <h1 className="t-title mt-1">Your Wallet</h1>
          <p className="text-[14px] text-ink-3 mt-1">
            Use your store credit balance at checkout for faster orders and instant refunds.
          </p>
        </div>
        <Link href="/checkout" className="btn btn-secondary btn-sm">
          Go to checkout
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.35fr] mt-8 items-start">
        {/* Left: Balance + Top Up */}
        <div className="space-y-6">
          <section className="card p-6 sm:p-7">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-ink-3">Available Balance</span>
              <div className="w-9 h-9 rounded-lg bg-paper border border-line flex items-center justify-center text-brand">
                <Wallet className="w-4 h-4" />
              </div>
            </div>
            <p className="text-[36px] font-extrabold text-ink tracking-tight mt-2 num">
              {loading ? "—" : lkr(balance)}
            </p>
            <p className="text-[13px] text-ink-3 mt-1">
              Valid across all stores on Multi-Vendor Marketplace
            </p>
          </section>

          <section className="card p-6 sm:p-7">
            <h2 className="t-section flex items-center gap-2">
              <Plus className="w-4 h-4 text-brand" />
              Add Store Credit
            </h2>
            <p className="text-[13px] text-ink-3 mt-1">Select an amount to top up your wallet.</p>

            <form onSubmit={handleTopUp} className="mt-5 space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {QUICK_AMOUNTS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setAmountInput(String(amt))}
                    className={`py-2 px-3 rounded-lg border text-[13px] font-semibold num transition-colors ${
                      Number(amountInput) === amt
                        ? "bg-ink text-white border-ink"
                        : "bg-white text-ink-2 border-line hover:border-line-strong"
                    }`}
                  >
                    {lkr(amt)}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-2 mb-1.5">Amount (LKR)</label>
                <input
                  type="number"
                  min={100}
                  step={50}
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  className="input num"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-2 mb-1.5">Payment Method</label>
                <div className="grid grid-cols-3 gap-2">
                  {METHODS.map((m) => {
                    const Icon = m.icon;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setMethod(m.id)}
                        className={`p-2.5 rounded-lg border text-xs font-medium flex flex-col items-center gap-1.5 transition-colors ${
                          method === m.id
                            ? "border-brand bg-brand-tint/40 text-brand-ink font-semibold"
                            : "border-line bg-white text-ink-2 hover:border-line-strong"
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{m.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
              {notice && (
                <p className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  {notice}
                </p>
              )}

              <button type="submit" disabled={submitting} className="btn btn-dark w-full">
                {submitting ? "Adding credit…" : `Add ${lkr(Number(amountInput) || 0)} to Wallet`}
              </button>
            </form>
          </section>
        </div>

        {/* Right: Transaction History */}
        <section className="card overflow-hidden">
          <div className="px-6 py-4 border-b border-line flex items-center justify-between">
            <h2 className="t-section">Transaction History</h2>
            <span className="text-xs text-ink-3 num">{transactions.length} records</span>
          </div>

          {loading ? (
            <div className="p-8 text-center text-sm text-ink-3">Loading transactions…</div>
          ) : transactions.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-sm font-medium text-ink">No wallet transactions yet</p>
              <p className="text-xs text-ink-3 mt-1">Top up your balance or apply store credit at checkout to see activity here.</p>
            </div>
          ) : (
            <div className="divide-y divide-line">
              {transactions.map((tx) => {
                const isCredit = tx.type === "CREDIT";
                return (
                  <div key={tx.id} className="px-6 py-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 border ${
                          isCredit
                            ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                            : "bg-paper border-line text-ink-2"
                        }`}
                      >
                        {isCredit ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink truncate">{tx.title}</p>
                        <p className="text-xs text-ink-3 mt-0.5">
                          {formatDate(tx.createdAt)}
                          {tx.reference ? ` · ${tx.reference}` : ""}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`text-sm font-bold num shrink-0 ${
                        isCredit ? "text-emerald-700" : "text-ink"
                      }`}
                    >
                      {isCredit ? "+" : "−"}
                      {lkr(tx.amount)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
