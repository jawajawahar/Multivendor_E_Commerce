"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { api, errorMessage } from "@/lib/api";
import { HOME_FOR_ROLE, ROLE_NAME, sessionFromAuth, writeSession } from "@/lib/session";
import { Logo } from "@/components/ui/Logo";
import { ActionError } from "@/components/console/ConsoleShell";

const ROLES = [
  { name: "Shoppers", where: "The shop", does: "Browse every seller's products, check out once, and track each package." },
  { name: "Sellers", where: "Seller Central", does: "Add products, ship orders, and follow payouts for their store." },
  { name: "Admin", where: "Admin console", does: "Approve sellers and products, settle disputes, and pay sellers." },
];

const DEMO = [
  { role: "Shopper", email: "jawahar@test.com", password: "Password123!" },
  { role: "Seller", email: "visiontech@hashnate.com", password: "Vendor123!" },
  { role: "Admin", email: "admin@hashnate.com", password: "Admin123!" },
];

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [mode, setMode] = useState<"signin" | "register">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      if (mode === "register") {
        await api.register({ email, password, fullName, phoneNumber: phone, roles: ["ROLE_CUSTOMER"] });
      }
      const session = sessionFromAuth(await api.login(email, password));
      writeSession(session);
      const next = params.get("next");
      const home = HOME_FOR_ROLE[session.role];
      const nextFits = next && (session.role === "CUSTOMER" ? !next.startsWith("/vendor") && !next.startsWith("/admin") : next.startsWith(home.split("/").slice(0, 2).join("/")));
      router.push(nextFits ? next! : home);
    } catch (err) {
      setError(mode === "signin" && (err as { status?: number }).status === 401 ? "That email and password don’t match an account." : errorMessage(err));
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="hidden lg:flex flex-col justify-between bg-night text-white p-12">
        <Logo inverted size="xl" />
        <div>
          <h2 className="font-display text-[40px] font-extrabold leading-[1.02] tracking-[-0.035em] text-white max-w-[14ch]">One marketplace, three ways in.</h2>
          <p className="mt-4 text-[17px] text-white/70 max-w-[40ch]">Sign in with your account and you&rsquo;ll land in the right place.</p>
          <dl className="mt-10 space-y-6 max-w-md">
            {ROLES.map((r) => (
              <div key={r.name} className="border-t border-white/15 pt-4">
                <dt className="flex items-baseline justify-between gap-4">
                  <span className="text-[18px] font-bold">{r.name}</span>
                  <span className="text-[13px] font-semibold uppercase tracking-[0.08em] text-white/50">{r.where}</span>
                </dt>
                <dd className="text-[15px] text-white/70 mt-1">{r.does}</dd>
              </div>
            ))}
          </dl>
        </div>
        <p className="text-[13px] text-white/40">© 2026 Hashnate Marketplace Pvt. Ltd.</p>
      </aside>

      <main className="flex flex-col px-4 sm:px-8 py-8 bg-white">
        <div className="lg:hidden">
          <Logo />
        </div>
        <div className="w-full max-w-[420px] m-auto py-10">
          <h1 className="t-page">{mode === "register" ? "Create a shopper account" : "Sign in"}</h1>
          <p className="mt-2 text-ink-2">
            {mode === "register" ? "Sellers apply separately from the Sell on Hashnate page." : "Shoppers, sellers and admins all sign in here."}
          </p>

          <form onSubmit={submit} className="mt-8 space-y-4">
            {mode === "register" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="fn" className="label">Full name</label>
                  <input id="fn" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="input" autoComplete="name" />
                </div>
                <div>
                  <label htmlFor="ph" className="label">Mobile</label>
                  <input id="ph" required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="input" autoComplete="tel" />
                </div>
              </div>
            )}
            <div>
              <label htmlFor="em" className="label">Email</label>
              <input id="em" required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input" autoComplete="email" />
            </div>
            <div>
              <label htmlFor="pw" className="label">Password</label>
              <input id="pw" required type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="input" autoComplete={mode === "register" ? "new-password" : "current-password"} />
            </div>
            <ActionError message={error} />
            <button type="submit" disabled={loading} className="btn btn-primary btn-lg w-full">
              {loading ? "Signing in…" : mode === "register" ? "Create account" : "Sign in"}
            </button>
          </form>

          {mode === "signin" && (
            <div className="mt-8">
              <p className="eyebrow">Demo accounts</p>
              <div className="mt-2 grid gap-2">
                {DEMO.map((d) => (
                  <button
                    key={d.email}
                    type="button"
                    onClick={() => {
                      setEmail(d.email);
                      setPassword(d.password);
                      setError(null);
                    }}
                    className="flex items-center justify-between gap-3 rounded-md border border-line-strong px-3.5 py-2.5 text-left hover:bg-paper hover:border-ink-4"
                  >
                    <span className="font-semibold">{d.role}</span>
                    <span className="font-mono text-[13px] text-ink-3 truncate">{d.email}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-8 pt-6 border-t border-line text-ink-2 space-y-2">
            {mode === "signin" ? (
              <p>
                New shopper?{" "}
                <button onClick={() => setMode("register")} className="link">Create an account</button>
              </p>
            ) : (
              <p>
                Already have an account?{" "}
                <button onClick={() => setMode("signin")} className="link">Sign in</button>
              </p>
            )}
            <p>
              Want to sell?{" "}
              <Link href="/sell" className="link">Open a store</Link>
            </p>
          </div>
          <Link href="/" className="mt-6 inline-block text-ink-3 font-medium hover:text-ink">← Back to the shop</Link>
        </div>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
