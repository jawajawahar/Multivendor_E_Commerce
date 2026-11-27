"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, errorMessage } from "@/lib/api";
import { sessionFromAuth, writeSession } from "@/lib/session";
import { ActionError } from "@/components/console/ConsoleShell";

const STEPS = [
  ["Apply", "Create your seller login and store below."],
  ["Get approved", "The Hashnate admin checks your details and activates your store."],
  ["Add products", "Each product is reviewed once, then goes live in the shop."],
  ["Ship and get paid", "Ship each order with your courier. Payouts follow delivery, minus 10% commission."],
];

export default function SellPage() {
  const router = useRouter();
  const [f, setF] = useState({ fullName: "", storeName: "", email: "", phone: "", password: "", description: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((p) => ({ ...p, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api.register({ email: f.email, password: f.password, fullName: f.fullName, phoneNumber: f.phone, roles: ["ROLE_VENDOR_OWNER"] });
      const first = sessionFromAuth(await api.login(f.email, f.password));
      writeSession(first);
      const store = await api.registerVendor({ ownerUserId: first.userId, storeName: f.storeName, email: f.email, phone: f.phone, description: f.description });
      await api.assignVendor(first.userId, store.id);
      // Sign in again so the token carries the new store.
      writeSession(sessionFromAuth(await api.login(f.email, f.password)));
      router.push("/vendor/dashboard");
    } catch (err) {
      setError(errorMessage(err));
      setLoading(false);
    }
  };

  return (
    <div className="max-w-[1180px] mx-auto px-4 sm:px-6 py-10 sm:py-14 grid gap-12 lg:grid-cols-[1fr_500px]">
      <div>
        <p className="eyebrow text-brand">Sell on Hashnate</p>
        <h1 className="t-display mt-3 max-w-[14ch]">Open a store for your electronics business.</h1>
        <p className="t-lead mt-5 max-w-[50ch]">Your products sit next to every other seller&rsquo;s in one shop. Shoppers check out once; each store ships its own package.</p>
        <ol className="mt-10 border-t border-line">
          {STEPS.map(([t, d], i) => (
            <li key={t} className="grid grid-cols-[44px_1fr] gap-2 py-5 border-b border-line">
              <span className="w-8 h-8 rounded-full bg-ink text-white text-[14px] font-bold flex items-center justify-center">{i + 1}</span>
              <div>
                <p className="text-[17px] font-bold">{t}</p>
                <p className="text-ink-2 mt-0.5">{d}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <form onSubmit={submit} className="card p-6 sm:p-7 self-start space-y-4">
        <h2 className="t-section">Apply to sell</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="sn" className="label">Your name</label>
            <input id="sn" required value={f.fullName} onChange={set("fullName")} className="input" autoComplete="name" />
          </div>
          <div>
            <label htmlFor="store" className="label">Store name</label>
            <input id="store" required value={f.storeName} onChange={set("storeName")} placeholder="e.g. Apex Audio Labs" className="input" />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="semail" className="label">Business email</label>
            <input id="semail" type="email" required value={f.email} onChange={set("email")} className="input" autoComplete="email" />
          </div>
          <div>
            <label htmlFor="sphone" className="label">Phone</label>
            <input id="sphone" type="tel" required value={f.phone} onChange={set("phone")} placeholder="+91" className="input" />
          </div>
        </div>
        <div>
          <label htmlFor="spw" className="label">Password</label>
          <input id="spw" type="password" required minLength={8} value={f.password} onChange={set("password")} className="input" autoComplete="new-password" />
          <p className="hint">You&rsquo;ll use this email and password to sign in to Seller Central.</p>
        </div>
        <div>
          <label htmlFor="sdesc" className="label">What do you sell?</label>
          <textarea id="sdesc" rows={3} required value={f.description} onChange={set("description")} placeholder="Product categories, brands you carry, where you ship from." className="input" />
        </div>
        <ActionError message={error} />
        <button type="submit" disabled={loading} className="btn btn-primary btn-lg w-full">
          {loading ? "Creating your store…" : "Apply and open Seller Central"}
        </button>
        <p className="text-ink-3">
          Already selling? <Link href="/login" className="link">Sign in</Link>
        </p>
      </form>
    </div>
  );
}
