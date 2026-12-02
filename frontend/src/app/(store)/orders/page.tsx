"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, Check, CreditCard, FileText, Landmark, Package, Printer, RotateCw, ShieldCheck, Smartphone, X } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { useStore } from "@/lib/store-context";
import { DISPUTE_STATUS, SHOPPER_STAGE, SHOPPER_STATUS_LABEL, Stage, stageOf } from "@/lib/labels";
import { formatDate, lkr } from "@/lib/format";
import { Dispute, Order } from "@/lib/types";
import { StatusMark } from "@/components/ui/StatusMark";
import { ProblemTarget, ReportProblemDialog } from "@/components/store/ReportProblemDialog";

const STAGES: { key: Stage | "PLACED"; label: string; num: string }[] = [
  { key: "PLACED", label: "Placed", num: "1" },
  { key: "TO_SHIP", label: "Packing", num: "2" },
  { key: "SHIPPED", label: "Shipped", num: "3" },
  { key: "DELIVERED", label: "Delivered", num: "4" },
];
const REACHED: Record<Stage, number> = { TO_SHIP: 1, SHIPPED: 2, DELIVERED: 3, CANCELLED: 0 };

function Progress({ stage }: { stage: Stage }) {
  const reached = REACHED[stage];
  return (
    <div className="py-2" aria-label="Delivery progress">
      <div className="flex items-center justify-between relative">
        <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-slate-200 -translate-y-1/2 z-0" />
        <div
          className="absolute top-1/2 left-0 h-0.5 bg-slate-900 -translate-y-1/2 z-0 transition-all duration-300"
          style={{ width: `${(reached / 3) * 100}%` }}
        />
        {STAGES.map((s, i) => {
          const isDone = i <= reached;
          const isCurrent = i === reached;
          return (
            <div key={s.key} className="flex flex-col items-center relative z-10">
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold transition-colors ${
                  isCurrent
                    ? "bg-slate-900 text-white ring-4 ring-slate-100"
                    : isDone
                    ? "bg-slate-900 text-white"
                    : "bg-white text-slate-400 border border-slate-300"
                }`}
              >
                {isDone && !isCurrent ? <Check className="w-3 h-3 stroke-[2.5]" /> : s.num}
              </div>
              <span
                className={`text-[11px] mt-1.5 whitespace-nowrap font-medium ${
                  isCurrent ? "text-slate-900 font-bold" : isDone ? "text-slate-700" : "text-slate-400"
                }`}
              >
                {s.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const REPAY_METHODS = [
  { id: "UPI", label: "UPI", note: "Google Pay, PhonePe, Paytm (Instant Demo Test)", icon: Smartphone },
  { id: "CARD", label: "Credit or debit card", note: "Visa, Mastercard, RuPay (Test Card Supported)", icon: CreditCard },
  { id: "NETBANKING", label: "Net banking", note: "All major banks", icon: Landmark },
];

export default function OrdersPage() {
  const { session, products } = useStore();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [problem, setProblem] = useState<ProblemTarget | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);
  const [checked, setChecked] = useState(false);

  // Re-pay state
  const [payingOrder, setPayingOrder] = useState<Order | null>(null);
  const [repayMethod, setRepayMethod] = useState("UPI");
  const [upiId, setUpiId] = useState("customer@okhdfcbank");
  const [cardNumber, setCardNumber] = useState("4242 4242 4242 4242");
  const [cardExpiry, setCardExpiry] = useState("12/28");
  const [cardCvv, setCardCvv] = useState("123");
  const [cardName, setCardName] = useState("");
  const [bank, setBank] = useState("HDFC Bank");
  const [paying, setPaying] = useState(false);
  const [payPhase, setPayPhase] = useState<string | null>(null);
  const [paySuccess, setPaySuccess] = useState<string | null>(null);

  // Cancellation state (Only allowed before shipping)
  const [cancellingSubId, setCancellingSubId] = useState<number | null>(null);
  const [cancelModalSub, setCancelModalSub] = useState<{ id: number; orderNumber: string; vendorName: string } | null>(null);

  const handleCancelSubOrder = async () => {
    if (!cancelModalSub) return;
    setCancellingSubId(cancelModalSub.id);
    try {
      await api.setSubOrderStatus(cancelModalSub.id, "CANCELLED");
      setCancelModalSub(null);
      await load();
    } catch (e) {
      alert("Failed to cancel package: " + errorMessage(e));
    } finally {
      setCancellingSubId(null);
    }
  };

  const load = useCallback(async () => {
    if (!session) return;
    setError(null);
    try {
      const [o, d] = await Promise.all([api.customerOrders(session.userId), api.customerDisputes(session.userId).catch(() => [])]);
      setOrders(o.sort((a, b) => b.id - a.id));
      setDisputes(d);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [session]);

  useEffect(() => {
    const t = setTimeout(() => setChecked(true), 50);
    load();
    return () => clearTimeout(t);
  }, [load]);

  const imageFor = (productId: number) => products.find((p) => p.id === productId)?.imageUrls[0];

  const handleRepay = async () => {
    if (!payingOrder || !session) return;
    setPaying(true);
    setPayPhase("Authorizing gateway transaction...");
    try {
      await new Promise((r) => setTimeout(r, 600));
      setPayPhase("Capturing payment & allocating platform escrow split...");
      await api.chargePayment({
        orderId: payingOrder.id,
        orderNumber: payingOrder.orderNumber,
        customerId: session.userId,
        amount: payingOrder.total,
        paymentMethod: repayMethod,
      });

      setPayPhase("Updating packages to Confirmed status...");
      await Promise.all(
        payingOrder.subOrders.map((sub) =>
          api.setSubOrderStatus(sub.id, "CONFIRMED").catch(() => {})
        )
      );

      const totalComm = payingOrder.subOrders.reduce((sum, s) => sum + (s.commission || 0), 0);
      const totalNet = payingOrder.subOrders.reduce((sum, s) => sum + (s.vendorEarnings || 0), 0);

      setPaySuccess(
        `Payment of ${lkr(payingOrder.total)} completed! ${lkr(totalComm)} retained as admin commission, ${lkr(totalNet)} routed to merchant escrow.`
      );
      setPayingOrder(null);
      await load();
    } catch (e) {
      alert("Payment failed: " + errorMessage(e));
    } finally {
      setPaying(false);
      setPayPhase(null);
    }
  };

  if (!session) {
    if (!checked) return null;
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center">
        <h1 className="t-page">Sign in to see your orders</h1>
        <p className="t-lead mt-3">Every package you&rsquo;ve ordered, from every store, with live tracking.</p>
        <Link href="/login?next=/orders" className="btn btn-primary btn-lg mt-6">Sign in</Link>
      </div>
    );
  }

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-8 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="t-page">Your orders</h1>
          <p className="t-lead mt-2">Each store ships its items as a separate package, so one order can arrive in parts.</p>
        </div>
        <button onClick={load} className="btn btn-secondary text-xs px-3 h-9 flex items-center gap-1.5">
          <RotateCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      {paySuccess && (
        <div className="mt-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{paySuccess}</span>
          </div>
          <button onClick={() => setPaySuccess(null)} className="text-emerald-700 hover:text-emerald-900">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="card mt-8 px-6 py-10 text-center">
          <p className="font-bold">Couldn&rsquo;t load your orders</p>
          <p className="text-ink-2 mt-1">{error}</p>
          <button onClick={load} className="btn btn-secondary mt-4"><RotateCw className="w-4 h-4" /> Try again</button>
        </div>
      )}

      {!error && orders === null && <div className="mt-8 h-48 card animate-pulse" aria-busy="true" />}

      {orders && orders.length === 0 && (
        <div className="card mt-8 px-6 py-16 text-center">
          <p className="text-[18px] font-bold">No orders yet</p>
          <p className="text-ink-2 mt-1.5">Orders you place appear here with tracking for each package.</p>
          <Link href="/" className="btn btn-dark mt-5">Start shopping</Link>
        </div>
      )}

      <div className="mt-8 space-y-6">
        {orders?.map((order) => {
          const hasPendingSub = order.subOrders.some((s) => s.status === "PENDING_PAYMENT");
          const isPending = order.status === "PENDING_PAYMENT" || hasPendingSub;
          const orderCommission = order.subOrders.reduce((sum, s) => sum + (s.commission || 0), 0);
          const orderVendorEarnings = order.subOrders.reduce((sum, s) => sum + (s.vendorEarnings || 0), 0);

          return (
            <article key={order.id} className="card overflow-hidden border border-slate-200 bg-white rounded-2xl shadow-xs">
              {/* Order Header */}
              <header className="px-5 py-3.5 bg-slate-50/70 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono text-xs font-bold text-slate-900 bg-white px-2.5 py-1 rounded-md border border-slate-200 shadow-2xs">
                    {order.orderNumber}
                  </span>
                  <span className="text-xs text-slate-500">
                    Placed on <strong className="text-slate-700 font-medium">{formatDate(order.createdAt)}</strong>
                  </span>
                  <span className="text-slate-300">·</span>
                  <span className="text-xs text-slate-500">
                    {order.subOrders.length} {order.subOrders.length === 1 ? "package" : "packages"}
                  </span>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <span className="text-[11px] text-slate-400 block font-medium uppercase tracking-wider">Total</span>
                    <span className="text-sm sm:text-base font-extrabold text-slate-900 num block">{lkr(order.total)}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setInvoiceOrder(order)}
                    className="btn btn-secondary text-xs h-8 px-3 font-medium flex items-center gap-1.5"
                    title="View & Print Order Invoice"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Invoice</span>
                  </button>

                  {isPending ? (
                    <button
                      onClick={() => {
                        setPayingOrder(order);
                        setCardName(session.fullName);
                      }}
                      className="btn btn-primary text-xs h-8 px-4 font-bold bg-slate-900 hover:bg-black text-white rounded-xl shadow-xs flex items-center gap-1.5"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>Pay Now</span>
                    </button>
                  ) : (
                    <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                      Paid & Confirmed
                    </span>
                  )}
                </div>
              </header>

              {/* Single Clean Escrow Split Strip */}
              <div className="px-5 py-2.5 bg-white border-b border-slate-100 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                  <span className="text-slate-500 font-medium">Financial Allocation:</span>
                  <span className="text-slate-700">
                    Platform Fee: <strong className="text-emerald-700 font-mono font-bold">{lkr(orderCommission)}</strong>
                  </span>
                  <span className="text-slate-300">·</span>
                  <span className="text-slate-700">
                    Merchant Net: <strong className="text-slate-900 font-mono font-bold">{lkr(orderVendorEarnings)}</strong>
                  </span>
                </div>

                {isPending ? (
                  <span className="text-[11px] font-medium text-amber-700 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    Payment authorization pending
                  </span>
                ) : (
                  <button
                    onClick={() => {
                      setPayingOrder(order);
                      setCardName(session.fullName);
                    }}
                    className="text-[11px] font-medium text-slate-500 hover:text-slate-800 underline"
                  >
                    Simulate Payment
                  </button>
                )}
              </div>

              {/* Sub-Orders / Packages */}
              <div className="divide-y divide-slate-100">
                {order.subOrders.map((sub, idx) => {
                  const stage = stageOf(sub.status);
                  const isSubPending = sub.status === "PENDING_PAYMENT";
                  const vendorName = sub.vendorName ?? products.find((p) => p.vendorId === sub.vendorId)?.vendorName ?? `Store #${sub.vendorId}`;
                  const dispute = disputes.find((d) => d.orderId === order.id && d.vendorId === sub.vendorId);

                  return (
                    <section key={sub.id} className="p-5 sm:p-6 space-y-4">
                      {/* Package Header */}
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Package {idx + 1} of {order.subOrders.length}
                          </p>
                          <h2 className="text-sm font-bold text-slate-900 mt-0.5">
                            From <span className="font-extrabold">{vendorName}</span>
                          </h2>
                        </div>
                        <div>
                          {isSubPending ? (
                            <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                              Awaiting Payment
                            </span>
                          ) : (
                            <StatusMark tone={SHOPPER_STATUS_LABEL[sub.status]?.tone || SHOPPER_STAGE[stage].tone}>
                              {SHOPPER_STATUS_LABEL[sub.status]?.label || SHOPPER_STAGE[stage].label}
                            </StatusMark>
                          )}
                        </div>
                      </div>

                      {/* Clean Delivery Stepper */}
                      <Progress stage={stage} />

                      {sub.trackingNumber && (
                        <p className="text-xs text-slate-500 font-mono">
                          Courier: <strong className="text-slate-800">{sub.carrier || "Standard Courier"}</strong> · #{sub.trackingNumber}
                        </p>
                      )}

                      {/* Items */}
                      <ul className="divide-y divide-slate-100 pt-1">
                        {sub.items.map((item) => (
                          <li key={item.id} className="py-2.5 flex items-center gap-3.5">
                            <Link
                              href={`/product/${item.productId}`}
                              className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-200/80 overflow-hidden shrink-0 flex items-center justify-center"
                            >
                              {imageFor(item.productId) ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={imageFor(item.productId)} alt="" className="w-full h-full object-cover" />
                              ) : (
                                <Package className="w-5 h-5 text-slate-400" />
                              )}
                            </Link>

                            <div className="flex-1 min-w-0">
                              <Link
                                href={`/product/${item.productId}`}
                                className="font-semibold hover:text-brand line-clamp-1 text-sm text-slate-900"
                              >
                                {item.name}
                              </Link>
                              <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                                <span>Qty {item.quantity} × {lkr(item.unitPrice)}</span>
                                {item.commissionRate !== undefined && (
                                  <>
                                    <span className="text-slate-300">·</span>
                                    <span className="text-slate-600 font-medium">Rate: {item.commissionRate}%</span>
                                  </>
                                )}
                              </div>
                            </div>

                            <span className="num font-bold text-slate-900 text-sm">
                              {lkr(item.lineTotal || item.unitPrice * item.quantity)}
                            </span>
                          </li>
                        ))}
                      </ul>

                      {/* Package Footer Actions */}
                      <div className="pt-2 flex flex-wrap items-center gap-3 border-t border-slate-100">
                        {dispute ? (
                          <p className="text-xs">
                            <span className="font-semibold text-slate-700">Issue:</span>{" "}
                            <StatusMark tone={DISPUTE_STATUS[dispute.status].tone}>{DISPUTE_STATUS[dispute.status].label}</StatusMark>
                          </p>
                        ) : stage === "CANCELLED" ? (
                          <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md">
                            Package Cancelled
                          </span>
                        ) : stage === "TO_SHIP" ? (
                          /* Only allow direct cancellation while item is still packing / unshipped */
                          <button
                            onClick={() =>
                              setCancelModalSub({
                                id: sub.id,
                                orderNumber: order.orderNumber,
                                vendorName,
                              })
                            }
                            disabled={cancellingSubId === sub.id}
                            className="btn btn-sm btn-secondary text-xs h-7 px-3 rounded-lg text-rose-600 hover:text-rose-700 hover:bg-rose-50 border-rose-200"
                          >
                            {cancellingSubId === sub.id ? "Cancelling…" : "Cancel Order"}
                          </button>
                        ) : (
                          /* Once SHIPPED or DELIVERED, cancellation is STRICTLY FORBIDDEN. Only Report an issue is available */
                          <button
                            onClick={() =>
                              setProblem({
                                orderId: order.id,
                                orderItemId: sub.items[0]?.id ?? 0,
                                orderNumber: order.orderNumber,
                                customerId: session.userId,
                                vendorId: sub.vendorId,
                                vendorName,
                                amount: sub.items.reduce((s, i) => s + (i.lineTotal || i.unitPrice * i.quantity), 0),
                              })
                            }
                            className="btn btn-sm btn-secondary text-xs h-7 px-2.5 rounded-lg text-slate-600"
                          >
                            Report an issue
                          </button>
                        )}
                        <Link href={`/?store=${sub.vendorId}`} className="text-xs font-semibold text-slate-600 hover:text-slate-900">
                          Visit store &rarr;
                        </Link>
                      </div>
                    </section>
                  );
                })}
              </div>

              <footer className="px-5 py-3 bg-slate-50/50 border-t border-slate-100 text-xs text-slate-500">
                Delivering to <strong className="text-slate-700 font-medium">{order.shippingAddress}</strong>
              </footer>
            </article>
          );
        })}
      </div>

      {/* Pay / Re-Pay Modal */}
      {payingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="card w-full max-w-lg p-6 sm:p-7 bg-white rounded-2xl shadow-xl space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">Complete Order Payment</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Order <span className="font-mono font-bold text-slate-800">{payingOrder.orderNumber}</span>
                </p>
              </div>
              <button
                onClick={() => !paying && setPayingOrder(null)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Split Breakdown Summary */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-xs font-bold text-slate-700 block mb-2">Escrow Split Allocation</span>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                  <span className="text-slate-500 block text-[11px]">Total To Pay</span>
                  <span className="font-bold text-slate-900 num text-sm mt-0.5 block">{lkr(payingOrder.total)}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                  <span className="text-slate-500 block text-[11px]">Admin Cut</span>
                  <span className="font-bold text-emerald-700 num text-sm mt-0.5 block">
                    {lkr(payingOrder.subOrders.reduce((sum, s) => sum + (s.commission || 0), 0))}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                  <span className="text-slate-500 block text-[11px]">Sellers Net</span>
                  <span className="font-bold text-slate-900 num text-sm mt-0.5 block">
                    {lkr(payingOrder.subOrders.reduce((sum, s) => sum + (s.vendorEarnings || 0), 0))}
                  </span>
                </div>
              </div>
            </div>

            {/* Payment Method Selector */}
            <div className="space-y-3">
              <span className="text-xs font-bold text-slate-700 block">Select Payment Method</span>
              <div className="space-y-2">
                {REPAY_METHODS.map((m) => {
                  const isSel = repayMethod === m.id;
                  return (
                    <div
                      key={m.id}
                      className={`rounded-xl border-2 transition-all p-3 cursor-pointer ${
                        isSel ? "border-slate-900 bg-slate-50/70" : "border-slate-200 hover:border-slate-300"
                      }`}
                      onClick={() => setRepayMethod(m.id)}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="repayMethod"
                          checked={isSel}
                          onChange={() => setRepayMethod(m.id)}
                          className="w-4 h-4 accent-slate-900"
                        />
                        <m.icon className={`w-4 h-4 ${isSel ? "text-slate-900" : "text-slate-500"}`} />
                        <div>
                          <p className="font-bold text-slate-900 text-xs">{m.label}</p>
                          <p className="text-[11px] text-slate-500">{m.note}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Method Inputs */}
            {repayMethod === "UPI" && (
              <div className="space-y-2 pt-1">
                <label className="block text-xs font-bold text-slate-700">UPI ID</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    className="input font-mono text-xs py-2 flex-1"
                    placeholder="name@upi"
                  />
                  <button
                    type="button"
                    onClick={() => setUpiId("customer@okhdfcbank")}
                    className="btn btn-secondary text-xs px-3"
                  >
                    Demo UPI
                  </button>
                </div>
              </div>
            )}

            {repayMethod === "CARD" && (
              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">Card Credentials</span>
                  <button
                    type="button"
                    onClick={() => {
                      setCardNumber("4242 4242 4242 4242");
                      setCardExpiry("12/28");
                      setCardCvv("123");
                      setCardName(session.fullName || "Jane Shopper");
                    }}
                    className="text-xs font-semibold text-slate-900 underline"
                  >
                    Auto-Fill Test Card
                  </button>
                </div>
                <input
                  type="text"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  className="input font-mono text-xs py-2 tracking-wider"
                  placeholder="Card Number"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                    className="input font-mono text-xs py-2"
                    placeholder="MM/YY"
                  />
                  <input
                    type="password"
                    maxLength={4}
                    value={cardCvv}
                    onChange={(e) => setCardCvv(e.target.value)}
                    className="input font-mono text-xs py-2"
                    placeholder="CVV"
                  />
                </div>
              </div>
            )}

            {repayMethod === "NETBANKING" && (
              <div className="space-y-2 pt-1">
                <label className="block text-xs font-bold text-slate-700">Bank</label>
                <select
                  value={bank}
                  onChange={(e) => setBank(e.target.value)}
                  className="input text-xs py-2 bg-white"
                >
                  <option value="HDFC Bank">HDFC Bank</option>
                  <option value="ICICI Bank">ICICI Bank</option>
                  <option value="State Bank of India">State Bank of India</option>
                  <option value="Axis Bank">Axis Bank</option>
                  <option value="Commercial Bank of Ceylon">Commercial Bank of Ceylon</option>
                  <option value="Sampath Bank">Sampath Bank</option>
                </select>
              </div>
            )}

            {payPhase && (
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs font-medium flex items-center gap-2">
                <div className="w-3.5 h-3.5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin shrink-0" />
                <span>{payPhase}</span>
              </div>
            )}

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                disabled={paying}
                onClick={() => setPayingOrder(null)}
                className="btn btn-secondary text-xs h-10 px-4"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={paying}
                onClick={handleRepay}
                className="btn btn-primary text-xs h-10 flex-1 font-bold"
              >
                {paying ? (payPhase || "Processing Payment…") : `Authorize & Pay ${lkr(payingOrder.total)}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Order Confirmation Modal */}
      {cancelModalSub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="card w-full max-w-md p-6 bg-white rounded-2xl shadow-xl space-y-4 animate-in fade-in zoom-in-95">
            <h3 className="text-base font-bold text-slate-900">Cancel this package?</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Are you sure you want to cancel the package from <strong className="text-slate-900 font-semibold">{cancelModalSub.vendorName}</strong>? Since the seller has not shipped it yet, the items will be cancelled immediately and your payment allocation reversed.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={cancellingSubId !== null}
                onClick={() => setCancelModalSub(null)}
                className="btn btn-secondary text-xs h-9 px-4"
              >
                Keep Order
              </button>
              <button
                type="button"
                disabled={cancellingSubId !== null}
                onClick={handleCancelSubOrder}
                className="btn btn-danger text-xs h-9 px-4 font-bold bg-rose-600 hover:bg-rose-700 text-white"
              >
                {cancellingSubId !== null ? "Cancelling…" : "Yes, Cancel Package"}
              </button>
            </div>
          </div>
        </div>
      )}

      <ReportProblemDialog target={problem} onClose={() => setProblem(null)} onSent={load} />

      {/* Customer Printable Order Invoice Modal */}
      {invoiceOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="card w-full max-w-2xl bg-white rounded-2xl shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50 print:hidden">
              <div>
                <h3 className="text-base font-bold text-slate-900">Order Invoice · {invoiceOrder.orderNumber}</h3>
                <p className="text-xs text-slate-500">Itemized receipt for your marketplace purchase</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="btn btn-dark btn-sm flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print / Save PDF
                </button>
                <button
                  type="button"
                  onClick={() => setInvoiceOrder(null)}
                  className="btn btn-secondary btn-sm"
                  aria-label="Close invoice"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-6 sm:p-8 overflow-y-auto space-y-6 text-sm text-slate-800">
              <div className="flex flex-wrap justify-between gap-4 pb-5 border-b border-slate-200">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Invoice</p>
                  <p className="text-lg font-bold text-slate-900 mt-0.5">INV-{invoiceOrder.orderNumber}</p>
                  <p className="text-xs text-slate-500 mt-1">Order Date: {formatDate(invoiceOrder.createdAt)}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Billed To</p>
                  <p className="font-semibold text-slate-900 mt-0.5">{session.fullName}</p>
                  <p className="text-xs text-slate-500">{session.email}</p>
                </div>
              </div>

              <div className="space-y-4">
                {invoiceOrder.subOrders.map((sub) => {
                  const vendorName =
                    sub.vendorName ??
                    products.find((p) => p.vendorId === sub.vendorId)?.vendorName ??
                    `Store #${sub.vendorId}`;
                  return (
                    <div key={sub.id} className="border border-slate-200 rounded-xl overflow-hidden">
                      <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800">Sold by {vendorName}</span>
                        <span className="font-mono text-slate-500">{sub.subOrderNumber}</span>
                      </div>
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-100 text-slate-500">
                          <tr>
                            <th className="py-2 px-4 font-medium">Item</th>
                            <th className="py-2 px-3 font-medium text-right">Qty</th>
                            <th className="py-2 px-3 font-medium text-right">Unit Price</th>
                            <th className="py-2 px-4 font-medium text-right">Amount</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 num">
                          {sub.items.map((item) => (
                            <tr key={item.id}>
                              <td className="py-2.5 px-4 font-medium text-slate-900">{item.name}</td>
                              <td className="py-2.5 px-3 text-right text-slate-600">{item.quantity}</td>
                              <td className="py-2.5 px-3 text-right text-slate-600">{lkr(item.unitPrice)}</td>
                              <td className="py-2.5 px-4 text-right font-semibold text-slate-900">{lkr(item.lineTotal)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  );
                })}
              </div>

              <div className="pt-4 border-t border-slate-200 flex flex-col items-end gap-1.5 num">
                <div className="flex items-center justify-between w-full max-w-xs text-base font-extrabold text-slate-900">
                  <span>Order Total</span>
                  <span>{lkr(invoiceOrder.total)}</span>
                </div>
                <p className="text-[11px] text-slate-400">
                  This is a computer-generated receipt for your order.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
