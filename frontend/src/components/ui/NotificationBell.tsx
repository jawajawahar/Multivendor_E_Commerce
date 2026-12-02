"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck, Send } from "lucide-react";
import { NotificationSeverity, PlatformNotification } from "@/lib/notifications";

interface NotificationBellProps {
  mode: "ADMIN" | "SELLER" | "BUYER";
  readerKey: string;
  userId?: number | null;
  vendorId?: number | null;
  isSeetu?: boolean;
  senderName?: string;
}

function severityDot(sev: NotificationSeverity) {
  if (sev === "URGENT") return "bg-red-500";
  if (sev === "WARNING") return "bg-amber-500";
  return "bg-[#1B6CF2]";
}

export function NotificationBell({
  mode,
  readerKey,
  userId,
  vendorId,
  isSeetu = false,
  senderName = "Seller",
}: NotificationBellProps) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<PlatformNotification[]>([]);
  const [composing, setComposing] = useState(false);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [severity, setSeverity] = useState<NotificationSeverity>("INFO");
  const [sending, setSending] = useState(false);
  const [sentOk, setSentOk] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (mode === "ADMIN") {
        params.set("scope", "admin");
      } else if (mode === "SELLER") {
        params.set("scope", "seller");
        if (vendorId) params.set("vendorId", String(vendorId));
      } else {
        params.set("scope", "buyer");
        if (userId) params.set("userId", String(userId));
        if (isSeetu) params.set("seetu", "1");
      }

      const res = await fetch(`/api/notifications?${params.toString()}`, { cache: "no-store" });
      const json = await res.json();
      if (Array.isArray(json?.data)) {
        setItems(json.data);
      }
    } catch {
      // ignore transient network errors
    }
  }, [mode, userId, vendorId, isSeetu]);

  useEffect(() => {
    load();
    const timer = setInterval(load, 20000);
    return () => clearInterval(timer);
  }, [load]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const unreadCount = items.filter((n) => !n.readBy.includes(readerKey)).length;

  const markRead = async (id?: string) => {
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          readerKey,
          id: id ?? null,
          scope: mode === "ADMIN" ? "admin" : undefined,
        }),
      });
      await load();
    } catch {}
  };

  const sendToAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    setSending(true);
    try {
      const res = await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target: "TO_ADMIN",
          targetLabel: "Platform Admin",
          senderRole: "SELLER",
          senderName,
          senderVendorId: vendorId ?? null,
          title: title.trim(),
          message: message.trim(),
          severity,
        }),
      });
      if (res.ok) {
        setTitle("");
        setMessage("");
        setSeverity("INFO");
        setComposing(false);
        setSentOk(true);
        setTimeout(() => setSentOk(false), 2500);
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          if (!open) load();
        }}
        aria-label="Notifications"
        className="relative inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#DCE6F5] bg-[#F4F7FC] hover:bg-[#E8F0FE] text-[#0D2459] transition-colors"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#EF4444] text-white text-[10px] font-bold flex items-center justify-center num">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 rounded-xl border border-[#DCE6F5] bg-white shadow-lg z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-[#EEF3FA] flex items-center justify-between bg-[#F8FAFC]">
            <div>
              <p className="text-sm font-bold text-[#0D2459]">
                {mode === "ADMIN" ? "Seller Alerts & Notifications" : "Notifications"}
              </p>
              <p className="text-[11px] text-[#64748B]">
                {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {mode === "SELLER" && (
                <button
                  type="button"
                  onClick={() => setComposing((v) => !v)}
                  className="text-xs font-semibold text-[#1B6CF2] hover:underline"
                >
                  {composing ? "Close" : "Alert Admin"}
                </button>
              )}
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => markRead()}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#526586] hover:text-[#0D2459]"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Mark all read</span>
                </button>
              )}
            </div>
          </div>

          {sentOk && (
            <div className="px-4 py-2 bg-emerald-50 text-emerald-800 text-xs font-medium border-b border-emerald-200">
              Alert sent to Platform Admin.
            </div>
          )}

          {mode === "SELLER" && composing && (
            <form onSubmit={sendToAdmin} className="p-4 border-b border-[#EEF3FA] bg-[#F8FAFC] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#0D2459]">Send Alert to Admin</span>
                <select
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value as NotificationSeverity)}
                  className="input !h-7 !py-0 !px-2 text-xs max-w-[110px]"
                >
                  <option value="INFO">Info</option>
                  <option value="WARNING">Warning</option>
                  <option value="URGENT">Urgent</option>
                </select>
              </div>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Subject (e.g. Stock delay or payout question)"
                className="input !h-8 text-xs"
              />
              <textarea
                required
                rows={2}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write your alert message to admin…"
                className="input !h-auto py-1.5 text-xs resize-none"
              />
              <button
                type="submit"
                disabled={sending}
                className="btn btn-primary btn-sm w-full text-xs flex items-center justify-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{sending ? "Sending…" : "Send to Admin"}</span>
              </button>
            </form>
          )}

          <div className="max-h-80 overflow-y-auto divide-y divide-[#EEF3FA]">
            {items.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-[#64748B]">
                {mode === "ADMIN"
                  ? "No alerts from sellers yet."
                  : "No notifications right now."}
              </div>
            ) : (
              items.slice(0, 15).map((n) => {
                const isUnread = !n.readBy.includes(readerKey);
                return (
                  <div
                    key={n.id}
                    onClick={() => isUnread && markRead(n.id)}
                    className={`px-4 py-3 text-left transition-colors ${
                      isUnread ? "bg-[#F0F6FF]/70 cursor-pointer hover:bg-[#E8F0FE]/70" : "bg-white"
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <span className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${severityDot(n.severity)}`} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-bold text-[#0D2459] truncate">{n.title}</p>
                          <span className="text-[10px] text-[#94A3B8] shrink-0">
                            {new Date(n.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-xs text-[#475569] mt-0.5 leading-relaxed">{n.message}</p>
                        <p className="text-[10.5px] text-[#64748B] mt-1">
                          From: <span className="font-semibold">{n.senderName}</span>
                          {n.severity !== "INFO" && (
                            <span className="ml-2 font-bold uppercase text-amber-700">· {n.severity}</span>
                          )}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {mode === "ADMIN" && (
            <div className="px-4 py-2.5 border-t border-[#EEF3FA] bg-[#F8FAFC] text-center">
              <Link
                href="/admin/notifications"
                onClick={() => setOpen(false)}
                className="text-xs font-semibold text-[#1B6CF2] hover:underline"
              >
                Open Notifications &amp; Broadcasts →
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
