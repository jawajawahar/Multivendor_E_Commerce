"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, Heart, Search, ShoppingBag, User } from "lucide-react";
import { api } from "@/lib/api";
import { useStore } from "@/lib/store-context";
import { Logo } from "@/components/ui/Logo";
import { NotificationBell } from "@/components/ui/NotificationBell";
import type { PlatformSettings } from "@/lib/platform-settings";
import { seetuApi } from "@/lib/seetu-api";

function SearchBox({ className = "" }: { className?: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const [term, setTerm] = useState(params.get("q") ?? "");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => setTerm(params.get("q") ?? ""), [params]);

  useEffect(() => {
    if (term.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    const t = setTimeout(async () => {
      const results = await api.autocomplete(term);
      setSuggestions(results.slice(0, 6));
      setActive(-1);
    }, 140);
    return () => clearTimeout(t);
  }, [term]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const go = (q: string) => {
    setOpen(false);
    setTerm(q);
    router.push(q.trim() ? `/?q=${encodeURIComponent(q.trim())}` : "/");
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open || suggestions.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, suggestions.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, -1));
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      go(suggestions[active]);
    }
  };

  return (
    <div ref={boxRef} className={`relative ${className}`}>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          go(term);
        }}
      >
        <Search className="w-4 h-4 text-ink-3 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={term}
          onChange={(e) => {
            setTerm(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder="Search cameras, headphones, consoles…"
          aria-label="Search products"
          className="input h-11 pl-10 bg-paper border-transparent hover:border-line-strong focus:bg-white"
        />
      </form>
      {open && suggestions.length > 0 && (
        <ul className="absolute left-0 right-0 top-full mt-1.5 card shadow-lift py-1.5 z-50" role="listbox">
          {suggestions.map((s, i) => (
            <li key={s} role="option" aria-selected={i === active}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => go(s)}
                className={`w-full text-left px-3.5 py-2 text-sm flex items-center gap-3 ${
                  i === active ? "bg-paper text-ink" : "text-ink-2 hover:bg-paper"
                }`}
              >
                <Search className="w-3.5 h-3.5 text-ink-4 shrink-0" />
                <span className="truncate">{s}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function AccountMenu() {
  const { session, signOut } = useStore();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  if (!session) {
    return (
      <Link href={`/login?next=${encodeURIComponent(pathname)}`} className="btn btn-ghost">
        <User className="w-[18px] h-[18px]" />
        <span className="hidden sm:inline">Sign in</span>
      </Link>
    );
  }

  const firstName = session.fullName.split(" ")[0];

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((o) => !o)} className="btn btn-ghost" aria-expanded={open}>
        <span className="w-7 h-7 rounded-full bg-brand-tint text-brand-ink text-[13px] font-semibold flex items-center justify-center">
          {firstName.charAt(0).toUpperCase()}
        </span>
        <span className="hidden sm:inline max-w-[120px] truncate">{firstName}</span>
        <ChevronDown className="w-3.5 h-3.5 text-ink-3" />
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-1.5 w-56 card shadow-lift py-1.5 z-50 text-sm">
          <div className="px-3.5 py-2 border-b border-line mb-1">
            <p className="font-medium text-ink truncate">{session.fullName}</p>
            <p className="text-[12px] text-ink-3 truncate">{session.email}</p>
          </div>
          <Link href="/orders" onClick={() => setOpen(false)} className="block px-3.5 py-2 text-ink-2 hover:bg-paper">
            Your orders
          </Link>
          <Link href="/wishlist" onClick={() => setOpen(false)} className="block px-3.5 py-2 text-ink-2 hover:bg-paper">
            Saved items
          </Link>
          <Link href="/wallet" onClick={() => setOpen(false)} className="block px-3.5 py-2 text-ink-2 hover:bg-paper">
            Wallet & credit
          </Link>
          <Link href="/seetu/mine" onClick={() => setOpen(false)} className="block px-3.5 py-2 text-ink-2 hover:bg-paper">
            Your seetu
          </Link>
          {session.role === "VENDOR" && (
            <Link href="/vendor/dashboard" className="block px-3.5 py-2 text-ink-2 hover:bg-paper">
              Seller Central
            </Link>
          )}
          {session.role === "ADMIN" && (
            <Link href="/admin" className="block px-3.5 py-2 text-ink-2 hover:bg-paper">
              Admin console
            </Link>
          )}
          <button
            onClick={() => {
              signOut();
              setOpen(false);
            }}
            className="w-full text-left px-3.5 py-2 text-ink-2 hover:bg-paper"
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}

export function StoreHeader() {
  const { cartCount, wishlistCount, openCart, session } = useStore();
  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [isSeetuMember, setIsSeetuMember] = useState(false);

  useEffect(() => {
    fetch("/api/settings", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        if (j?.data) setSettings(j.data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!session) {
      setIsSeetuMember(false);
      return;
    }
    seetuApi
      .getMyMemberships()
      .then((m) => setIsSeetuMember(Array.isArray(m) && m.length > 0))
      .catch(() => setIsSeetuMember(false));

    const pingEngagement = () => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
      fetch("/api/engagement", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: session.userId, seconds: 30 }),
      }).catch(() => {});
    };
    const timer = setInterval(pingEngagement, 30000);
    return () => clearInterval(timer);
  }, [session]);

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-line">
      {settings?.maintenanceMode && (
        <div className="bg-[#0D2459] text-white text-center text-xs sm:text-[13px] font-medium px-4 py-2">
          {settings.maintenanceMessage || "Scheduled maintenance is in progress."}
        </div>
      )}
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 h-18 sm:h-20 flex items-center gap-4 sm:gap-8">
        <Logo size="lg" />
        <SearchBox className="hidden md:block flex-1 max-w-2xl" />
        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          {settings?.allowNewSellerApplications !== false && (
            <Link
              href="/sell"
              className="btn btn-ghost hidden md:inline-flex text-[14px] font-semibold text-brand hover:text-brand-ink"
            >
              Sell on Marketplace
            </Link>
          )}
          <Link href="/seetu" className="btn btn-ghost">
            Seetu
          </Link>
          <Link href="/orders" className="btn btn-ghost hidden lg:inline-flex">
            Orders
          </Link>
          <AccountMenu />
          {session && (
            <NotificationBell
              mode="BUYER"
              userId={session.userId}
              isSeetu={isSeetuMember}
              readerKey={`user:${session.userId}`}
            />
          )}
          <Link href="/wishlist" className="btn btn-ghost relative" aria-label={`Saved items, ${wishlistCount} items`}>
            <Heart className="w-[18px] h-[18px]" />
            <span className="hidden lg:inline">Saved</span>
            {wishlistCount > 0 && (
              <span className="num min-w-[20px] h-5 px-1.5 rounded-full bg-ink text-white text-[11px] font-semibold flex items-center justify-center">
                {wishlistCount}
              </span>
            )}
          </Link>
          <button onClick={openCart} className="btn btn-ghost relative" aria-label={`Bag, ${cartCount} items`}>
            <ShoppingBag className="w-[18px] h-[18px]" />
            <span className="hidden sm:inline">Bag</span>
            {cartCount > 0 && (
              <span className="num min-w-[20px] h-5 px-1.5 rounded-full bg-brand text-white text-[11px] font-semibold flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>

      <div className="md:hidden px-4 pb-3">
        <SearchBox />
      </div>
    </header>
  );
}
