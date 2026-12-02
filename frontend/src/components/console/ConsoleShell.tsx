"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ExternalLink, LogOut, Menu, RotateCw, X, type LucideIcon } from "lucide-react";
import { clearSession, Role, useRequireRole } from "@/lib/session";
import { Logo } from "@/components/ui/Logo";
import { NotificationBell } from "@/components/ui/NotificationBell";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  count?: number;
  group?: string;
}

interface ConsoleShellProps {
  role: Role;
  product: string;
  nav: NavItem[];
  dark?: boolean;
  children: React.ReactNode;
}

export function ConsoleShell({ role, product, nav, dark, children }: ConsoleShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const session = useRequireRole(role, pathname);
  const [menuOpen, setMenuOpen] = useState(false);

  if (!session) return <div className="min-h-screen bg-paper" />;

  const homeHref = nav[0].href;
  const isActive = (href: string) => (href === homeHref ? pathname === href : pathname.startsWith(href));
  const currentNav = nav.find((item) => isActive(item.href)) ?? nav[0];

  const sidebar = (
    <div className={`h-full flex flex-col ${dark ? "bg-[#0D2B72] text-white" : "bg-white"}`}>
      <div className={`h-16 px-4 sm:px-5 flex items-center border-b ${dark ? "border-white/10 bg-[#0A235E]" : "border-line"}`}>
        <Logo href={homeHref} product={product} inverted={dark} size="md" />
      </div>
      <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto scrollbar-thin" aria-label={product}>
        {nav.map((item, idx) => {
          const active = isActive(item.href);
          const prevGroup = idx > 0 ? nav[idx - 1].group : undefined;
          const showGroupHeader = Boolean(item.group && item.group !== prevGroup);

          return (
            <div key={item.href}>
              {showGroupHeader && (
                <div
                  className={`px-3 pt-5 pb-2 text-[11px] font-bold uppercase tracking-wider select-none ${
                    idx === 0 ? "pt-1" : "mt-1 border-t border-white/10"
                  } ${dark ? "text-blue-200/55" : "text-ink-4 border-line"}`}
                >
                  {item.group}
                </div>
              )}
              <Link
                href={item.href}
                onClick={() => setMenuOpen(false)}
                aria-current={active ? "page" : undefined}
                className={`relative flex items-center gap-3 h-10 px-3 rounded-lg text-[14.5px] transition-all ${
                  dark
                    ? active
                      ? "bg-[#071A4A] text-white font-semibold shadow-xs"
                      : "text-blue-100/80 font-medium hover:text-white hover:bg-white/10"
                    : active
                    ? "bg-brand-tint text-brand-ink font-semibold"
                    : "text-ink-2 font-medium hover:bg-paper hover:text-ink"
                }`}
              >
                {dark && active && (
                  <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-[#38BDF8]" />
                )}
                <item.icon className={`w-[18px] h-[18px] shrink-0 ${dark && active ? "text-[#38BDF8]" : ""}`} strokeWidth={2} />
                <span className="flex-1 truncate">{item.label}</span>
                {item.count !== undefined && item.count > 0 && (
                  <span
                    className={`num min-w-[22px] h-[22px] px-1.5 rounded-full text-[11.5px] font-bold flex items-center justify-center ${
                      dark ? "bg-[#06B6D4] text-white" : "bg-warning-tint text-warning"
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </Link>
            </div>
          );
        })}
      </nav>
      <div className={`p-3 border-t ${dark ? "border-white/10 bg-[#0A235E]/60" : "border-line"}`}>
        <Link
          href="/"
          className={`flex items-center justify-between px-3 py-2 text-[13.5px] font-medium rounded-lg ${
            dark ? "text-blue-100/75 hover:text-white hover:bg-white/10" : "text-ink-3 hover:text-ink"
          }`}
        >
          <span>Open the shop</span>
          <ExternalLink className="w-3.5 h-3.5 opacity-75" />
        </Link>
        <div className="flex items-center gap-3 px-3 py-2 mt-1">
          <span
            className={`w-9 h-9 rounded-full flex items-center justify-center text-[14px] font-bold shrink-0 ${
              dark ? "bg-[#1B6CF2] text-white ring-2 ring-white/20" : "bg-paper border border-line text-ink"
            }`}
          >
            {session.fullName.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className={`text-[14px] font-semibold truncate ${dark ? "text-white" : "text-ink"}`}>{session.fullName}</p>
            <p className={`text-[12px] truncate ${dark ? "text-blue-200/70" : "text-ink-3"}`}>{session.email}</p>
          </div>
          <button
            onClick={() => {
              clearSession();
              router.push("/login");
            }}
            aria-label="Sign out"
            title="Sign out"
            className={`p-1.5 rounded-md ${dark ? "text-blue-200/70 hover:text-white hover:bg-white/10" : "text-ink-3 hover:text-ink hover:bg-paper"}`}
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className={`min-h-screen ${dark ? "admin-theme bg-[#F4F7FC]" : "bg-[#EBF3FC]"}`}>
      <aside className={`hidden lg:block fixed inset-y-0 left-0 w-64 z-30 border-r ${dark ? "bg-[#0D2B72] border-[#0A235E]" : "bg-white border-line"}`}>{sidebar}</aside>

      <div className={`lg:hidden sticky top-0 z-30 h-16 px-4 flex items-center justify-between border-b ${dark ? "bg-[#0D2B72] border-[#0A235E]" : "bg-white border-line"}`}>
        <Logo href={homeHref} product={product} inverted={dark} size="md" />
        <button onClick={() => setMenuOpen(true)} aria-label="Open menu" className={`p-2 -mr-2 ${dark ? "text-white" : "text-ink"}`}>
          <Menu className="w-5 h-5" />
        </button>
      </div>
      {menuOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-ink/50" onClick={() => setMenuOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 shadow-panel">
            {sidebar}
            <button onClick={() => setMenuOpen(false)} aria-label="Close menu" className={`absolute top-4 right-3 p-1.5 ${dark ? "text-white" : "text-ink"}`}>
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      <main className={`lg:pl-64 min-h-screen relative overflow-hidden ${dark ? "bg-[#F4F7FC]" : "bg-gradient-to-br from-[#EBF3FC] via-[#F2F6FD] to-[#E5EFFB]"}`}>
        {dark ? (
          <header className="hidden lg:flex h-14 bg-white border-b border-[#E4ECF7] px-8 items-center justify-between sticky top-0 z-20">
            <div className="flex items-center gap-2.5 text-xs">
              <span className="font-bold uppercase tracking-wider text-[#64748B]">Admin Console</span>
              <span className="text-[#CBD5E1]">/</span>
              <span className="font-semibold text-[#0D2459]">{currentNav?.label ?? "Overview"}</span>
            </div>
            <div className="flex items-center gap-3">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#0D2459] bg-[#F4F7FC] hover:bg-[#E8F0FE] border border-[#DCE6F5] transition-colors"
              >
                <span>View Live Store</span>
                <ExternalLink className="w-3.5 h-3.5 text-[#1B6CF2]" />
              </Link>
              <NotificationBell mode="ADMIN" readerKey="admin" senderName={session.fullName} />
            </div>
          </header>
        ) : (
          <header className="hidden lg:flex h-14 bg-white/90 backdrop-blur-xs border-b border-line px-8 items-center justify-between sticky top-0 z-20">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-bold uppercase tracking-wider text-ink-3">Seller Central</span>
              <span className="text-line-strong">/</span>
              <span className="font-semibold text-ink">{currentNav?.label ?? "Dashboard"}</span>
            </div>
            <div className="flex items-center gap-3">
              <NotificationBell
                mode="SELLER"
                vendorId={session.vendorId}
                readerKey={`vendor:${session.vendorId || session.userId}`}
                senderName={session.fullName}
              />
            </div>
          </header>
        )}

        {!dark && (
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            <div className="absolute -top-24 -left-20 w-[460px] h-[460px] rounded-full bg-sky-200/35 blur-3xl" />
            <div className="absolute top-1/4 -right-24 w-[580px] h-[580px] rounded-full bg-indigo-200/30 blur-3xl" />
            <div className="absolute bottom-10 left-1/3 w-[500px] h-[500px] rounded-full bg-blue-200/25 blur-3xl" />
          </div>
        )}

        <div className="relative z-10 max-w-[1480px] mx-auto px-4 sm:px-8 py-6 sm:py-8">{children}</div>
      </main>
    </div>
  );
}

export function PageHeader({ title, actions }: { title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
      <div>
        <h1 className="t-page">{title}</h1>
      </div>
      {actions && <div className="flex gap-2">{actions}</div>}
    </div>
  );
}

export function StatTile({ label, value, note, tone }: { label: string; value: string; note?: string; tone?: "warning" | "positive" }) {
  return (
    <div className="card px-5 py-4">
      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{label}</p>
      <p className={`num mt-2 text-3xl font-extrabold tracking-tight ${tone === "warning" ? "text-amber-600" : "text-slate-900"}`}>{value}</p>
      {note && <p className="text-xs text-slate-500 mt-1">{note}</p>}
    </div>
  );
}

export function Panel({ title, action, children, flush }: { title: string; action?: React.ReactNode; children: React.ReactNode; flush?: boolean }) {
  return (
    <section className="card overflow-hidden">
      <div className="px-5 h-14 flex items-center justify-between border-b border-line">
        <h2 className="text-base font-bold tracking-tight text-slate-900">{title}</h2>
        {action}
      </div>
      <div className={flush ? "" : "p-5"}>{children}</div>
    </section>
  );
}

export function Tabs<T extends string>({
  value,
  onChange,
  items,
}: {
  value: T;
  onChange: (v: T) => void;
  items: { id: T; label: string; count?: number; hint?: string }[];
}) {
  return (
    <div
      className={`grid gap-3 sm:gap-4 mb-6 ${
        items.length === 2
          ? "grid-cols-2"
          : items.length === 3
          ? "grid-cols-2 sm:grid-cols-3"
          : "grid-cols-2 lg:grid-cols-4"
      }`}
      role="tablist"
    >
      {items.map((t) => {
        const isSelected = value === t.id;
        return (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={isSelected}
            onClick={() => onChange(t.id)}
            className={`card p-4 sm:p-5 text-left transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between border ${
              isSelected
                ? "border-[#1B6CF2] ring-2 ring-[#1B6CF2]/15 bg-white shadow-sm"
                : "border-[#E4ECF7] bg-white hover:border-[#BFD4F7] hover:bg-[#F9FBFF]"
            }`}
          >
            {/* Top Row: Label & Active Dot */}
            <div className="flex items-center justify-between gap-2">
              <span
                className={`text-[11px] sm:text-xs font-bold uppercase tracking-wider line-clamp-1 ${
                  isSelected ? "text-[#1B6CF2] font-extrabold" : "text-[#64748B]"
                }`}
              >
                {t.label}
              </span>
              {isSelected && (
                <span className="w-2 h-2 rounded-full bg-[#1B6CF2] shrink-0" />
              )}
            </div>

            {/* Bottom Row: Large Numeric Count & Filter status */}
            <div className="mt-2.5 sm:mt-3 flex items-baseline justify-between gap-2">
              <span
                className={`num text-2xl sm:text-3xl font-extrabold tracking-tight ${
                  isSelected ? "text-[#0D2459]" : "text-[#334155]"
                }`}
              >
                {t.count !== undefined ? t.count : "—"}
              </span>
              <span
                className={`text-[11px] font-semibold ${
                  isSelected ? "text-[#1B6CF2]" : "text-[#94A3B8]"
                }`}
              >
                {isSelected ? "Active view" : "Filter"}
              </span>
            </div>

            {/* Bottom Accent line for selected card */}
            {isSelected && (
              <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-[#1B6CF2]" />
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Loading and error states shared by every console page. */
export function LoadState({ loading, error, onRetry, children }: { loading: boolean; error: string | null; onRetry: () => void; children: React.ReactNode }) {
  if (error) {
    return (
      <div className="card px-6 py-12 text-center">
        <p className="text-[17px] font-bold">Couldn&rsquo;t load this page</p>
        <p className="text-ink-2 mt-1.5">{error}</p>
        <button onClick={onRetry} className="btn btn-secondary mt-5">
          <RotateCw className="w-4 h-4" /> Try again
        </button>
      </div>
    );
  }
  if (loading) {
    return (
      <div className="space-y-3" aria-busy="true" aria-label="Loading">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-20 card animate-pulse bg-white" />
        ))}
      </div>
    );
  }
  return <>{children}</>;
}

/** Inline error for a failed action inside a page or dialog. */
export function ActionError({ message }: { message: string | null }) {
  if (!message) return null;
  return <p className="rounded-md bg-critical-tint text-critical text-[14px] font-medium px-3.5 py-2.5" role="alert">{message}</p>;
}
