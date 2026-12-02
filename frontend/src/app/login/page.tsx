"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { HOME_FOR_ROLE, sessionFromAuth, writeSession } from "@/lib/session";
import { ActionError } from "@/components/console/ConsoleShell";

function AnimatedBrandMark({ state }: { state: "idle" | "unlocked" | "shake" }) {
  return (
    <div
      className={`relative w-16 h-16 sm:w-20 sm:h-20 mx-auto select-none transition-transform ${
        state === "shake" ? "animate-logo-shake" : ""
      }`}
      aria-label="Marketplace Logo"
    >
      {/* Top Handle / Lock Arch */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo-handle.png"
        alt=""
        className={`absolute inset-0 w-full h-full object-contain pointer-events-none ${
          state === "unlocked" ? "animate-logo-unlock-handle" : ""
        }`}
      />
      {/* Bag Body */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo-bag.png"
        alt="Marketplace Logo"
        className={`absolute inset-0 w-full h-full object-contain pointer-events-none ${
          state === "unlocked" ? "animate-logo-unlock-bag" : ""
        }`}
      />
    </div>
  );
}

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [mode, setMode] = useState<"signin" | "register">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [authAnim, setAuthAnim] = useState<"idle" | "unlocked" | "shake">("idle");
  const [shakeKey, setShakeKey] = useState(0);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setAuthAnim("idle");
    try {
      if (mode === "register") {
        await api.register({ email, password, fullName, phoneNumber: phone, roles: ["ROLE_CUSTOMER"] });
      }
      const session = sessionFromAuth(await api.login(email, password));
      writeSession(session);
      setAuthAnim("unlocked");

      const next = params.get("next");
      const home = HOME_FOR_ROLE[session.role];
      const nextFits =
        next &&
        (session.role === "CUSTOMER"
          ? !next.startsWith("/vendor") && !next.startsWith("/admin")
          : next.startsWith(home.split("/").slice(0, 2).join("/")));

      setTimeout(() => {
        router.push(nextFits ? next! : home);
      }, 700);
    } catch (err) {
      setError(
        mode === "signin" && (err as { status?: number }).status === 401
          ? "Invalid email or password. Please check your credentials."
          : errorMessage(err)
      );
      setShakeKey((k) => k + 1);
      setAuthAnim("shake");
      setTimeout(() => setAuthAnim("idle"), 500);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7FB] flex flex-col justify-between px-4 py-8 sm:px-6">
      <div className="max-w-[440px] w-full mx-auto">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#526586] hover:text-[#0D2459] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to store</span>
        </Link>
      </div>

      <main className="w-full max-w-[440px] mx-auto my-auto py-8">
        <div className="rounded-2xl border border-[#DCE6F5] bg-white shadow-xs overflow-hidden">
          {/* Subtle 3-color brand accent bar matching the official logo */}
          <div className="h-1.5 w-full flex">
            <div className="flex-1 bg-[#1B6CF2]" />
            <div className="flex-1 bg-[#16A34A]" />
            <div className="w-1/4 bg-[#EF4444]" />
          </div>

          <div className="p-7 sm:p-9">
            <div className="flex flex-col items-center text-center mb-7">
              <AnimatedBrandMark key={shakeKey} state={authAnim} />
              <h1 className="mt-4 text-2xl font-extrabold text-[#0D2459] tracking-tight">
                {mode === "register" ? "Create an account" : "Welcome back"}
              </h1>
              <p className="mt-1 text-sm text-[#64748B]">
                {mode === "register"
                  ? "Sign up to shop and track your orders."
                  : "Sign in to your marketplace account."}
              </p>
            </div>

            <form onSubmit={submit} className="space-y-4">
              {mode === "register" && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="fn" className="label">Full name</label>
                    <input
                      id="fn"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your name"
                      className="input"
                      autoComplete="name"
                    />
                  </div>
                  <div>
                    <label htmlFor="ph" className="label">Mobile</label>
                    <input
                      id="ph"
                      required
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+94 77 123 4567"
                      className="input"
                      autoComplete="tel"
                    />
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="em" className="label">Email address</label>
                <input
                  id="em"
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="input"
                  autoComplete="email"
                />
              </div>

              <div>
                <label htmlFor="pw" className="label">Password</label>
                <div className="relative">
                  <input
                    id="pw"
                    required
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="input pr-11"
                    autoComplete={mode === "register" ? "new-password" : "current-password"}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0D2459] p-1"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <ActionError message={error} />

              <button
                type="submit"
                disabled={loading}
                className="btn w-full h-11 bg-[#1B6CF2] hover:bg-[#1558C9] text-white font-semibold rounded-xl transition-colors disabled:opacity-60"
              >
                {loading
                  ? mode === "register"
                    ? "Creating account…"
                    : "Signing in…"
                  : mode === "register"
                    ? "Create account"
                    : "Sign in"}
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-[#EEF3FA] text-center text-sm text-[#526586] space-y-2">
              {mode === "signin" ? (
                <p>
                  New customer?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setMode("register");
                      setError(null);
                    }}
                    className="font-semibold text-[#1B6CF2] hover:text-[#0D2459]"
                  >
                    Create an account
                  </button>
                </p>
              ) : (
                <p>
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setMode("signin");
                      setError(null);
                    }}
                    className="font-semibold text-[#1B6CF2] hover:text-[#0D2459]"
                  >
                    Sign in
                  </button>
                </p>
              )}
              <p className="text-xs text-[#64748B]">
                Want to sell on our platform?{" "}
                <Link href="/sell" className="font-semibold text-[#16A34A] hover:underline">
                  Apply as a Seller
                </Link>
              </p>
            </div>
          </div>
        </div>
      </main>

      <div className="text-center text-xs text-[#94A3B8]">
        Secure marketplace authentication
      </div>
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
