"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, CreditCard, Landmark, Lock, ShieldCheck, Smartphone, Wallet } from "lucide-react";
import { api, COMMISSION_PERCENT, errorMessage } from "@/lib/api";
import { useStore } from "@/lib/store-context";
import { lkr, shippingFor } from "@/lib/format";
import { Order } from "@/lib/types";
import { groupByVendor } from "@/components/store/CartDrawer";
import { ActionError } from "@/components/console/ConsoleShell";

import { DEFAULT_PLATFORM_SETTINGS, PlatformSettings } from "@/lib/platform-settings";

const STEPS = ["Delivery", "Payment", "Review"] as const;

const METHODS = [
  { id: "UPI", label: "UPI", note: "Google Pay, PhonePe, Paytm (Instant Demo Test)", icon: Smartphone },
  { id: "CARD", label: "Credit or debit card", note: "Visa, Mastercard, RuPay (Test Card Supported)", icon: CreditCard },
  { id: "NETBANKING", label: "Net banking", note: "All major Indian & Sri Lankan banks", icon: Landmark },
  { id: "COD", label: "Cash on delivery", note: "Pay when each package arrives", icon: Wallet },
];

export default function CheckoutPage() {
  const { cart, clearCart, session } = useStore();
  const [step, setStep] = useState(0);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [pincode, setPincode] = useState("");
  const [method, setMethod] = useState("UPI");
  const [upiId, setUpiId] = useState("customer@okhdfcbank");
  const [cardNumber, setCardNumber] = useState("4242 4242 4242 4242");
  const [cardExpiry, setCardExpiry] = useState("12/28");
  const [cardCvv, setCardCvv] = useState("123");
  const [cardName, setCardName] = useState("");
  const [bank, setBank] = useState("HDFC Bank");
  const [placing, setPlacing] = useState(false);
  const [paymentPhase, setPaymentPhase] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deliveryError, setDeliveryError] = useState<string | null>(null);
  const [placed, setPlaced] = useState<Order | null>(null);
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>(DEFAULT_PLATFORM_SETTINGS);
  const [promoCode, setPromoCode] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<{ code: string; discountAmount: number } | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [promoBusy, setPromoBusy] = useState(false);
  const [walletBalance, setWalletBalance] = useState(0);
  const [useWallet, setUseWallet] = useState(false);
  const [buyerStats, setBuyerStats] = useState<{ orderCount: number; lifetimeSpend: number }>({
    orderCount: 0,
    lifetimeSpend: 0,
  });

  useEffect(() => {
    if (!session) return;
    fetch(`/api/wallet?userId=${session.userId}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        if (j?.data) setWalletBalance(Number(j.data.balance ?? 0));
      })
      .catch(() => {});
  }, [session]);

  useEffect(() => {
    fetch("/api/settings", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        if (j?.data) {
          const s = j.data as PlatformSettings;
          setPlatformSettings(s);
          const allowed = METHODS.filter((m) => {
            if (m.id === "COD") return s.enableCod;
            if (m.id === "CARD") return s.enableCard;
            if (m.id === "NETBANKING") return s.enableBankTransfer;
            if (m.id === "UPI") return s.enableUpi;
            return true;
          });
          if (allowed.length > 0) {
            setMethod((cur) => (allowed.some((a) => a.id === cur) ? cur : allowed[0].id));
          }
        }
      })
      .catch(() => {});
  }, []);

  const enabledMethods = METHODS.filter((m) => {
    if (m.id === "COD") return platformSettings.enableCod;
    if (m.id === "CARD") return platformSettings.enableCard;
    if (m.id === "NETBANKING") return platformSettings.enableBankTransfer;
    if (m.id === "UPI") return platformSettings.enableUpi;
    return true;
  });

  useEffect(() => {
    if (session) {
      setFullName((v) => v || session.fullName || "");
      setCardName((v) => v || session.fullName || "");
      api
        .customerOrders(session.userId)
        .then((list: Order[]) => {
          const valid = (Array.isArray(list) ? list : []).filter((o) => o.status !== "CANCELLED");
          setBuyerStats({
            orderCount: valid.length,
            lifetimeSpend: valid.reduce((s, o) => s + (o.total || 0), 0),
          });
        })
        .catch(() => {});
    }
  }, [session]);

  const applyPromoCode = async () => {
    if (!promoCode.trim()) return;
    setPromoBusy(true);
    setPromoError(null);
    try {
      const res = await fetch("/api/promotions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "VALIDATE_COUPON",
          code: promoCode.trim(),
          orderTotal: total,
          userId: session?.userId,
          orderCount: buyerStats.orderCount,
          lifetimeSpend: buyerStats.lifetimeSpend,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.data) {
        throw new Error(json?.error || "Invalid promo code");
      }
      setAppliedPromo({ code: json.data.code, discountAmount: json.data.discountAmount });
    } catch (e) {
      setAppliedPromo(null);
      setPromoError(e instanceof Error ? e.message : "Could not apply promo code");
    } finally {
      setPromoBusy(false);
    }
  };

  const fillDemoAddress = () => {
    setFullName(session?.fullName || "Mohamed Jawahar");
    setPhone("+94 75 257 2722");
    setAddress("No. 45, Market Street, Fort");
    setCity("Colombo, Western Province");
    setPincode("00100");
    setDeliveryError(null);
  };

  const groups = groupByVendor(cart);
  const subtotal = cart.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const shipping = shippingFor(subtotal);
  const promoDiscount = appliedPromo ? Math.min(subtotal + shipping, appliedPromo.discountAmount) : 0;
  const walletApplied = useWallet ? Math.min(walletBalance, Math.max(0, subtotal + shipping - promoDiscount)) : 0;
  const total = Math.max(0, subtotal + shipping - promoDiscount - walletApplied);
  const fullAddress = [address, city, pincode].filter(Boolean).join(", ");

  const estimatedCommission = cart.reduce((sum, item) => {
    const rate = item.commissionRate !== undefined ? item.commissionRate : COMMISSION_PERCENT;
    return sum + (item.unitPrice * item.quantity * rate) / 100;
  }, 0);
  const estimatedVendorNet = Math.max(0, subtotal - estimatedCommission);

  const placeOrder = async () => {
    if (!session) return;
    setPlacing(true);
    setError(null);
    try {
      if (method !== "COD") {
        setPaymentPhase("Authorizing payment gateway transaction...");
        await new Promise((r) => setTimeout(r, 600));
      }

      setPaymentPhase("Splitting order and registering sub-orders...");
      const order = await api.checkout({
        customerId: session.userId,
        customerEmail: session.email,
        customerName: fullName,
        shippingAddress: `${fullAddress} · ${phone}`,
        billingAddress: fullAddress,
        items: cart.map((i) => ({
          productId: i.productId,
          vendorId: i.vendorId,
          productName: i.name,
          sku: i.sku,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
          commissionRate: i.commissionRate !== undefined ? i.commissionRate : COMMISSION_PERCENT,
        })),
      });

      if (method !== "COD") {
        setPaymentPhase("Capturing payment & allocating platform escrow split...");
        await api.chargePayment({
          orderId: order.id,
          orderNumber: order.orderNumber,
          customerId: session.userId,
          amount: order.total || total,
          paymentMethod: method,
        });

        // Immediately confirm sub-orders so vendors see packages ready to ship
        await Promise.all(
          order.subOrders.map((sub) =>
            api.setSubOrderStatus(sub.id, "CONFIRMED").catch(() => {})
          )
        );
      }

      if (appliedPromo) {
        fetch("/api/promotions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "REDEEM_COUPON", code: appliedPromo.code }),
        }).catch(() => {});
      }

      if (walletApplied > 0) {
        await fetch("/api/wallet", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId: session.userId,
            action: "DEBIT",
            amount: walletApplied,
            title: "Applied at Checkout",
            reference: order.orderNumber,
          }),
        }).catch(() => {});
      }

      clearCart();
      setPlaced(order);
      window.scrollTo({ top: 0 });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setPlacing(false);
      setPaymentPhase(null);
    }
  };

  if (placed) {
    const totalCommission = placed.subOrders.reduce((sum, s) => sum + (s.commission || 0), 0);
    const totalVendorEarnings = placed.subOrders.reduce((sum, s) => sum + (s.vendorEarnings || 0), 0);

    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <div className="w-14 h-14 rounded-full bg-positive text-white flex items-center justify-center shadow-sm">
          <Check className="w-7 h-7" strokeWidth={2.5} />
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight mt-4">Order Placed & Payment Captured!</h1>
        <p className="text-base text-slate-600 mt-2">
          Thank you, <span className="font-semibold text-slate-900">{fullName.split(" ")[0]}</span>. Your order number is{" "}
          <span className="font-mono font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
            {placed.orderNumber}
          </span>
          . Packages have been routed to each independent seller.
        </p>

        {/* Real-time Escrow Split & Revenue Breakdown Verification Card */}
        <div className="card mt-8 p-6 sm:p-7 bg-slate-50 border border-slate-200 rounded-2xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 mb-5">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Financial Escrow Split Verification</span>
              </span>
              <p className="text-xs text-slate-500 mt-0.5">
                Live automated platform fee deduction and merchant payout distribution
              </p>
            </div>
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
              ✓ Split Allocated
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
            <div className="p-4 rounded-xl bg-white border border-slate-200">
              <span className="text-xs text-slate-500 block">Total Customer Paid</span>
              <span className="text-xl font-black text-slate-900 num block mt-1">
                {lkr(placed.total || total)}
              </span>
            </div>
            <div className="p-4 rounded-xl bg-white border border-slate-200">
              <span className="text-xs text-slate-500 block">Admin Platform Fee</span>
              <span className="text-xl font-black text-emerald-700 num block mt-1">
                {lkr(totalCommission)}
              </span>
            </div>
            <div className="p-4 rounded-xl bg-white border border-slate-200">
              <span className="text-xs text-slate-500 block">Seller Net Payout</span>
              <span className="text-xl font-black text-slate-900 num block mt-1">
                {lkr(totalVendorEarnings)}
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700 block">
              Package & Sub-Order Breakdown:
            </span>
            {placed.subOrders.map((s, i) => {
              const vendor = groups.find((g) => g.vendorId === s.vendorId)?.vendorName ?? s.vendorName ?? `Store #${s.vendorId}`;
              return (
                <div key={s.id} className="p-4 rounded-xl bg-white border border-slate-200 text-xs flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-slate-900 text-sm">
                      Package {i + 1} · {vendor}
                    </p>
                    <p className="text-slate-500 mt-0.5">
                      Sub-Order: <span className="font-mono text-slate-700">{s.subOrderNumber}</span>
                    </p>
                    <p className="text-slate-600 mt-1">
                      {s.items.map((it) => `${it.name} × ${it.quantity}`).join(", ")}
                    </p>
                  </div>
                  <div className="flex items-center gap-5 text-right">
                    <div>
                      <span className="text-[11px] text-slate-500 block">Admin Cut</span>
                      <span className="font-bold text-emerald-700 text-sm num">{lkr(s.commission)}</span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-500 block">Seller Net</span>
                      <span className="font-bold text-slate-900 text-sm num">{lkr(s.vendorEarnings)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/orders" className="btn btn-primary text-sm px-6 h-11 rounded-xl">
            Track your order (Customer)
          </Link>
          <Link href="/vendor/orders" className="btn btn-secondary text-sm px-6 h-11 rounded-xl">
            View in Seller Portal ↗
          </Link>
          <Link href="/admin/settlements" className="btn btn-secondary text-sm px-6 h-11 rounded-xl">
            View Admin Settlements ↗
          </Link>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center">
        <h1 className="t-page">Your bag is empty</h1>
        <p className="t-lead mt-3">Add a few products before checking out.</p>
        <Link href="/" className="btn btn-dark btn-lg mt-6">Browse products</Link>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center">
        <h1 className="t-page">Sign in to check out</h1>
        <p className="t-lead mt-3">Your bag is saved. Sign in so you can track each package from your orders page.</p>
        <div className="mt-6 flex justify-center gap-2">
          <Link href="/login?next=/checkout" className="btn btn-primary btn-lg">Sign in</Link>
          <Link href="/" className="btn btn-secondary btn-lg">Keep shopping</Link>
        </div>
      </div>
    );
  }

  if (session.role !== "CUSTOMER") {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center">
        <h1 className="t-page">Use a shopper account</h1>
        <p className="t-lead mt-3">You&rsquo;re signed in as a {session.role === "VENDOR" ? "seller" : "admin"}. Sign in with a shopper account to place orders.</p>
        <Link href="/login?next=/checkout" className="btn btn-primary btn-lg mt-6">Switch account</Link>
      </div>
    );
  }

  const handleContinueToPayment = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!fullName.trim()) {
      setDeliveryError("Please enter your full name.");
      return;
    }
    if (!phone.trim() || phone.replace(/\D/g, "").length < 7) {
      setDeliveryError("Please enter a valid mobile number (at least 7 digits).");
      return;
    }
    if (!address.trim()) {
      setDeliveryError("Please enter your delivery street address.");
      return;
    }
    if (!city.trim()) {
      setDeliveryError("Please enter your city and state/province.");
      return;
    }
    if (!pincode.trim() || pincode.trim().length < 4) {
      setDeliveryError("Please enter a valid postal / PIN code (at least 4 digits).");
      return;
    }
    setDeliveryError(null);
    setStep(1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="max-w-[1180px] mx-auto px-4 sm:px-6 py-8 sm:py-10">
      <h1 className="t-page">Checkout</h1>

      <ol className="mt-6 flex items-center gap-2" aria-label="Checkout steps">
        {STEPS.map((label, i) => (
          <li key={label} className="flex items-center gap-2">
            <button
              onClick={() => i < step && setStep(i)}
              disabled={i > step}
              className={`flex items-center gap-2 ${i <= step ? "text-ink" : "text-ink-4"} ${i < step ? "hover:text-brand" : ""}`}
              aria-current={i === step ? "step" : undefined}
            >
              <span
                className={`num w-7 h-7 rounded-full text-[13px] font-bold flex items-center justify-center border-2 ${
                  i < step ? "bg-ink border-ink text-white" : i === step ? "border-ink text-ink" : "border-line-strong text-ink-4"
                }`}
              >
                {i < step ? <Check className="w-3.5 h-3.5" strokeWidth={3} /> : i + 1}
              </span>
              <span className={i === step ? "font-bold" : "font-medium"}>{label}</span>
            </button>
            {i < STEPS.length - 1 && <span className="w-8 sm:w-14 h-0.5 bg-line-strong" />}
          </li>
        ))}
      </ol>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px] items-start">
        <div className="card p-5 sm:p-7">
          {step === 0 && (
            <form onSubmit={handleContinueToPayment} className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="t-section">Where should we deliver?</h2>
                <button
                  type="button"
                  onClick={fillDemoAddress}
                  className="text-xs font-semibold text-slate-900 underline hover:text-brand"
                >
                  Auto-Fill Demo Address
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="name" className="label text-xs font-semibold text-slate-700 block mb-1">
                    Full name
                  </label>
                  <input
                    id="name"
                    required
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (deliveryError) setDeliveryError(null);
                    }}
                    className="input"
                    autoComplete="name"
                    placeholder="Enter your full name"
                  />
                </div>
                <div>
                  <label htmlFor="phone" className="label text-xs font-semibold text-slate-700 block mb-1">
                    Mobile number
                  </label>
                  <input
                    id="phone"
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (deliveryError) setDeliveryError(null);
                    }}
                    className="input"
                    placeholder="+94 75 257 2722"
                    autoComplete="tel"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="address" className="label text-xs font-semibold text-slate-700 block mb-1">
                  Flat, building, street
                </label>
                <input
                  id="address"
                  required
                  value={address}
                  onChange={(e) => {
                    setAddress(e.target.value);
                    if (deliveryError) setDeliveryError(null);
                  }}
                  className="input"
                  placeholder="Street address, apartment, suite"
                  autoComplete="street-address"
                />
              </div>

              <div className="grid gap-4 grid-cols-1 sm:grid-cols-[1fr_160px]">
                <div>
                  <label htmlFor="city" className="label text-xs font-semibold text-slate-700 block mb-1">
                    City and state / province
                  </label>
                  <input
                    id="city"
                    required
                    value={city}
                    onChange={(e) => {
                      setCity(e.target.value);
                      if (deliveryError) setDeliveryError(null);
                    }}
                    className="input"
                    placeholder="Colombo, Western Province"
                  />
                </div>
                <div>
                  <label htmlFor="pin" className="label text-xs font-semibold text-slate-700 block mb-1">
                    Postal / PIN code
                  </label>
                  <input
                    id="pin"
                    required
                    value={pincode}
                    onChange={(e) => {
                      setPincode(e.target.value.replace(/[^\w\d]/g, ""));
                      if (deliveryError) setDeliveryError(null);
                    }}
                    className="input font-mono"
                    placeholder="00100"
                    autoComplete="postal-code"
                  />
                </div>
              </div>

              {deliveryError && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
                  ⚠️ {deliveryError}
                </div>
              )}

              <p className="t-meta">Order updates go to {session.email}.</p>
              <button
                type="submit"
                className="btn btn-primary btn-lg w-full sm:w-auto font-bold cursor-pointer"
              >
                Continue to payment &rarr;
              </button>
            </form>
          )}

          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="t-section">How would you like to pay?</h2>
                <p className="text-xs text-slate-500 mt-1">
                  All transactions run through instant escrow split. Test credentials are ready for simulation.
                </p>
              </div>

              <div className="space-y-3" role="radiogroup">
                {enabledMethods.map((m) => {
                  const isSelected = method === m.id;
                  return (
                    <div
                      key={m.id}
                      className={`rounded-xl border-2 transition-all overflow-hidden ${
                        isSelected ? "border-slate-900 bg-slate-50/60 shadow-sm" : "border-slate-200 hover:border-slate-300 bg-white"
                      }`}
                    >
                      <label className="flex items-center gap-4 px-4 py-3.5 cursor-pointer">
                        <input
                          type="radio"
                          name="method"
                          checked={isSelected}
                          onChange={() => setMethod(m.id)}
                          className="w-4 h-4 accent-slate-900"
                        />
                        <m.icon className={`w-5 h-5 ${isSelected ? "text-slate-900" : "text-slate-500"}`} />
                        <div className="flex-1">
                          <p className="font-bold text-slate-900 text-sm">{m.label}</p>
                          <p className="text-xs text-slate-500">{m.note}</p>
                        </div>
                      </label>

                      {isSelected && (
                        <div className="px-4 pb-4 pt-2 border-t border-slate-200 bg-white">
                          {m.id === "UPI" && (
                            <div className="space-y-3">
                              <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">
                                  Virtual Payment Address (UPI ID)
                                </label>
                                <div className="flex gap-2">
                                  <input
                                    type="text"
                                    value={upiId}
                                    onChange={(e) => setUpiId(e.target.value)}
                                    placeholder="yourname@bank"
                                    className="input font-mono text-sm py-2 flex-1"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => setUpiId("customer@okhdfcbank")}
                                    className="btn btn-secondary text-xs px-3 whitespace-nowrap"
                                  >
                                    Test UPI
                                  </button>
                                </div>
                              </div>
                              <div className="flex flex-wrap gap-2 text-[11px] text-slate-500 items-center">
                                <span className="font-semibold text-slate-700">Quick Test IDs:</span>
                                {["customer@okhdfcbank", "tester@upi", "shopper@icici"].map((id) => (
                                  <button
                                    key={id}
                                    type="button"
                                    onClick={() => setUpiId(id)}
                                    className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 font-mono"
                                  >
                                    {id}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          {m.id === "CARD" && (
                            <div className="space-y-3">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-slate-700">Test Card Details</span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setCardNumber("4242 4242 4242 4242");
                                    setCardExpiry("12/28");
                                    setCardCvv("123");
                                    setCardName(fullName || "Jane Shopper");
                                  }}
                                  className="text-xs font-semibold text-slate-900 underline hover:text-brand"
                                >
                                  Auto-Fill Test Card
                                </button>
                              </div>
                              <div>
                                <label className="block text-xs text-slate-600 mb-1">Card Number</label>
                                <input
                                  type="text"
                                  value={cardNumber}
                                  onChange={(e) => setCardNumber(e.target.value)}
                                  className="input font-mono text-sm py-2 tracking-wider"
                                  placeholder="4242 4242 4242 4242"
                                />
                              </div>
                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <label className="block text-xs text-slate-600 mb-1">Expiry (MM/YY)</label>
                                  <input
                                    type="text"
                                    value={cardExpiry}
                                    onChange={(e) => setCardExpiry(e.target.value)}
                                    className="input font-mono text-sm py-2"
                                    placeholder="12/28"
                                  />
                                </div>
                                <div>
                                  <label className="block text-xs text-slate-600 mb-1">CVV</label>
                                  <input
                                    type="password"
                                    maxLength={4}
                                    value={cardCvv}
                                    onChange={(e) => setCardCvv(e.target.value)}
                                    className="input font-mono text-sm py-2"
                                    placeholder="123"
                                  />
                                </div>
                              </div>
                              <div>
                                <label className="block text-xs text-slate-600 mb-1">Cardholder Name</label>
                                <input
                                  type="text"
                                  value={cardName}
                                  onChange={(e) => setCardName(e.target.value)}
                                  className="input text-sm py-2"
                                  placeholder="Full Name as on card"
                                />
                              </div>
                            </div>
                          )}

                          {m.id === "NETBANKING" && (
                            <div className="space-y-3">
                              <label className="block text-xs font-bold text-slate-700 mb-1">Select Bank</label>
                              <select
                                value={bank}
                                onChange={(e) => setBank(e.target.value)}
                                className="input text-sm py-2 bg-white"
                              >
                                <option value="HDFC Bank">HDFC Bank</option>
                                <option value="ICICI Bank">ICICI Bank</option>
                                <option value="State Bank of India">State Bank of India</option>
                                <option value="Axis Bank">Axis Bank</option>
                                <option value="Commercial Bank of Ceylon">Commercial Bank of Ceylon</option>
                                <option value="Sampath Bank">Sampath Bank</option>
                                <option value="Bank of Ceylon">Bank of Ceylon</option>
                              </select>
                              <p className="text-xs text-slate-500">
                                Simulated gateway will auto-authorize netbanking credentials for {bank}.
                              </p>
                            </div>
                          )}

                          {m.id === "COD" && (
                            <div className="text-xs text-slate-600 space-y-1">
                              <p className="font-semibold text-slate-800">Doorstep Cash Collection</p>
                              <p>Pay cash or scan QR when each seller package arrives. Commission is deducted upon completed delivery.</p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between text-xs font-bold text-slate-900 border-b border-slate-200 pb-2 mb-2">
                  <span className="flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>Live Escrow Protection</span>
                  </span>
                  <span className="text-emerald-700 font-semibold">Automatic Split Allocation</span>
                </div>
                <p className="text-xs text-slate-600">
                  Customer payment is securely escrowed. Admin retains the item-level commission cut, and net seller funds are unlocked upon verified delivery.
                </p>
              </div>

              <div className="flex gap-2">
                <button onClick={() => setStep(0)} className="btn btn-secondary btn-lg">Back</button>
                <button onClick={() => setStep(2)} className="btn btn-primary btn-lg">Review order & split</button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <h2 className="t-section">Review and place your order</h2>
              <dl className="grid sm:grid-cols-2 gap-4">
                <div className="rounded-md bg-paper p-4">
                  <dt className="flex justify-between text-[14px] font-bold">
                    Deliver to
                    <button onClick={() => setStep(0)} className="link text-[14px]">Change</button>
                  </dt>
                  <dd className="mt-1.5 text-xs">
                    <span className="font-bold text-slate-900">{fullName}</span> · {phone}
                    <br />
                    <span className="text-slate-600">{fullAddress}</span>
                  </dd>
                </div>
                <div className="rounded-md bg-paper p-4">
                  <dt className="flex justify-between text-[14px] font-bold">
                    Pay with
                    <button onClick={() => setStep(1)} className="link text-[14px]">Change</button>
                  </dt>
                  <dd className="mt-1.5 text-xs text-slate-700">
                    <span className="font-semibold">{METHODS.find((m) => m.id === method)?.label}</span>
                    {method === "UPI" && <span className="block font-mono text-[11px] text-slate-500 mt-0.5">{upiId}</span>}
                    {method === "CARD" && <span className="block font-mono text-[11px] text-slate-500 mt-0.5">•••• {cardNumber.slice(-4) || "4242"} ({cardExpiry})</span>}
                    {method === "NETBANKING" && <span className="block text-[11px] text-slate-500 mt-0.5">{bank}</span>}
                  </dd>
                </div>
              </dl>

              {/* Real-time Escrow Split Preview Card */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between text-xs font-bold text-slate-900 border-b border-slate-200 pb-2 mb-3">
                  <span className="flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>Real-time Financial Split Preview</span>
                  </span>
                  <span className="text-emerald-700">Per-item commission</span>
                </div>
                <div className="grid grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-white border border-slate-200">
                    <span className="text-slate-500 block text-[11px]">Total To Pay</span>
                    <span className="font-black text-slate-900 num text-base mt-0.5 block">{lkr(total)}</span>
                  </div>
                  <div className="p-3 rounded-lg bg-white border border-slate-200">
                    <span className="text-slate-500 block text-[11px]">Admin Platform Fee</span>
                    <span className="font-black text-emerald-700 num text-base mt-0.5 block">{lkr(estimatedCommission)}</span>
                  </div>
                  <div className="p-3 rounded-lg bg-white border border-slate-200">
                    <span className="text-slate-500 block text-[11px]">Sellers Net Payout</span>
                    <span className="font-black text-slate-900 num text-base mt-0.5 block">{lkr(estimatedVendorNet)}</span>
                  </div>
                </div>
              </div>

              {groups.map((g, idx) => (
                <section key={g.vendorId} className="border border-slate-200 rounded-xl p-4 bg-white">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Package {idx + 1} of {groups.length} · {g.vendorName}
                    </h3>
                    <span className="text-xs text-slate-500 font-mono">Store #{g.vendorId}</span>
                  </div>
                  <ul className="divide-y divide-slate-100">
                    {g.items.map((i) => {
                      const rate = i.commissionRate !== undefined ? i.commissionRate : COMMISSION_PERCENT;
                      const lineTot = i.unitPrice * i.quantity;
                      const comm = (lineTot * rate) / 100;
                      const net = lineTot - comm;
                      return (
                        <li key={i.productId} className="flex gap-3 py-3 items-center">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          {i.imageUrl ? <img src={i.imageUrl} alt="" className="w-12 h-12 rounded-lg object-cover bg-slate-100 border border-slate-200" /> : <span className="block w-12 h-12 rounded-lg bg-slate-100 border border-slate-200" />}
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-slate-900 text-sm line-clamp-1">{i.name}</p>
                            <div className="flex flex-wrap gap-2 text-xs text-slate-500 num mt-0.5">
                              <span>Qty {i.quantity} × {lkr(i.unitPrice)}</span>
                              <span>·</span>
                              <span className="text-emerald-700 font-medium">Rate: {rate}%</span>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="num font-bold text-slate-900 block text-sm">{lkr(lineTot)}</span>
                            <span className="text-[11px] text-slate-400 block num">Seller: {lkr(net)}</span>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}

              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
                <p className="text-xs font-bold text-slate-700">Have a Promo / Loyalty Code?</p>
                <div className="flex gap-2">
                  <input
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                    placeholder="Enter promo code (e.g. VIP500)"
                    className="input !h-9 text-xs font-mono uppercase flex-1"
                  />
                  <button
                    type="button"
                    onClick={applyPromoCode}
                    disabled={promoBusy || !promoCode.trim()}
                    className="btn btn-secondary btn-sm text-xs px-4"
                  >
                    {promoBusy ? "Checking…" : "Apply"}
                  </button>
                </div>
                {promoError && <p className="text-xs font-medium text-red-600">{promoError}</p>}
                {appliedPromo && (
                  <div className="flex items-center justify-between text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-lg">
                    <span>Code {appliedPromo.code} applied (-{lkr(promoDiscount)})</span>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedPromo(null);
                        setPromoCode("");
                      }}
                      className="text-slate-500 hover:text-slate-900 underline"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-slate-800">Store Wallet Credit</p>
                  <p className="text-xs text-slate-500 mt-0.5 num">
                    Available balance: <strong className="text-slate-900">{lkr(walletBalance)}</strong>
                    {walletApplied > 0 && <span className="text-emerald-700 font-semibold"> · Applying -{lkr(walletApplied)}</span>}
                  </p>
                </div>
                {walletBalance > 0 ? (
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={useWallet}
                      onChange={(e) => setUseWallet(e.target.checked)}
                      className="w-4 h-4 accent-slate-900 rounded"
                    />
                    Apply credit
                  </label>
                ) : (
                  <Link href="/wallet" className="text-xs font-semibold text-brand hover:underline">
                    Top up wallet
                  </Link>
                )}
              </div>

              {paymentPhase && (
                <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs font-medium flex items-center gap-2.5">
                  <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin shrink-0" />
                  <span>{paymentPhase}</span>
                </div>
              )}

              <ActionError message={error} />
              <div className="flex gap-2">
                <button onClick={() => setStep(1)} disabled={placing} className="btn btn-secondary btn-lg">Back</button>
                <button onClick={placeOrder} disabled={placing} className="btn btn-primary btn-lg flex-1 sm:flex-none">
                  {placing ? (paymentPhase || "Processing…") : method === "COD" ? `Place order · ${lkr(total)}` : `Pay ${lkr(total)}`}
                </button>
              </div>
            </div>
          )}
        </div>

        <aside className="card p-5 lg:sticky lg:top-[130px]">
          <h2 className="text-[17px] font-bold font-sans">Order summary</h2>
          <ul className="mt-4 space-y-3">
            {cart.map((i) => (
              <li key={i.productId} className="flex gap-3 text-[14px]">
                <span className="relative shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {i.imageUrl ? <img src={i.imageUrl} alt="" className="w-12 h-12 rounded-md object-cover bg-tile" /> : <span className="block w-12 h-12 rounded-md bg-tile" />}
                  <span className="num absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-ink text-white text-[11px] font-bold flex items-center justify-center">{i.quantity}</span>
                </span>
                <span className="flex-1 min-w-0 line-clamp-2 text-ink-2">{i.name}</span>
                <span className="num font-semibold">{lkr(i.unitPrice * i.quantity)}</span>
              </li>
            ))}
          </ul>
          <dl className="num mt-5 pt-4 border-t border-line space-y-2">
            <div className="flex justify-between text-ink-2">
              <dt>Subtotal</dt>
              <dd>{lkr(subtotal)}</dd>
            </div>
            <div className="flex justify-between text-ink-2">
              <dt>Delivery ({groups.length} {groups.length === 1 ? "package" : "packages"})</dt>
              <dd>{shipping === 0 ? "Free" : lkr(shipping)}</dd>
            </div>
            <div className="flex justify-between text-[18px] font-bold pt-3 border-t border-line">
              <dt>Total</dt>
              <dd>{lkr(total)}</dd>
            </div>
          </dl>
          <p className="t-meta mt-3">The order service may add tax; the final amount shows on your orders page.</p>
        </aside>
      </div>
    </div>
  );
}
