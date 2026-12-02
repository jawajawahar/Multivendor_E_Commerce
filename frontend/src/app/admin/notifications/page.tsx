"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Plus, RefreshCw, Send, Trash2 } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { useAdmin } from "@/lib/console-state";
import { seetuApi } from "@/lib/seetu-api";
import {
  NotificationSeverity,
  NotificationTarget,
  PlatformNotification,
} from "@/lib/notifications";
import { ActionError, PageHeader } from "@/components/console/ConsoleShell";
import { Dialog } from "@/components/ui/Dialog";

interface BuyerOption {
  id: number;
  fullName: string;
  email: string;
}

interface SeetuUserOption {
  userId: number;
  fullName: string;
  email: string;
  phone: string;
}

const TARGET_LABELS: Record<NotificationTarget, string> = {
  ALL_SELLERS: "All Sellers",
  SINGLE_SELLER: "Specific Seller",
  ALL_BUYERS: "All Marketplace Buyers",
  SINGLE_BUYER: "Specific Buyer",
  ALL_SEETU: "All Seetu Users",
  SINGLE_SEETU: "Specific Seetu User",
  TO_ADMIN: "From Seller → Admin",
};

export default function AdminNotificationsPage() {
  const { stores } = useAdmin();
  const [tab, setTab] = useState<"SENT" | "INBOX">("SENT");
  const [items, setItems] = useState<PlatformNotification[]>([]);
  const [buyers, setBuyers] = useState<BuyerOption[]>([]);
  const [seetuUsers, setSeetuUsers] = useState<SeetuUserOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [audienceFilter, setAudienceFilter] = useState<string>("ALL");

  // Compose modal state
  const [composing, setComposing] = useState(false);
  const [target, setTarget] = useState<NotificationTarget>("ALL_SELLERS");
  const [selectedTargetId, setSelectedTargetId] = useState<string>("");
  const [severity, setSeverity] = useState<NotificationSeverity>("INFO");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/notifications?scope=all", { cache: "no-store" });
      const json = await res.json();
      setItems(Array.isArray(json?.data) ? json.data : []);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  const loadRecipients = useCallback(async () => {
    try {
      const [usersRes, groups] = await Promise.all([
        api.allUsers().catch(() => []),
        seetuApi.listAdminGroups().catch(() => []),
      ]);
      const userList: any[] = Array.isArray(usersRes) ? usersRes : usersRes?.data || [];
      setBuyers(
        userList
          .filter((u) => Array.isArray(u.roles) && u.roles.includes("ROLE_CUSTOMER"))
          .map((u) => ({ id: u.id, fullName: u.fullName, email: u.email }))
      );

      if (Array.isArray(groups) && groups.length > 0) {
        const details = await Promise.all(groups.map((g) => seetuApi.getAdminGroup(g.id).catch(() => null)));
        const map = new Map<number, SeetuUserOption>();
        for (const d of details) {
          if (!d) continue;
          for (const m of d.members) {
            if (m.userId && !map.has(m.userId)) {
              map.set(m.userId, {
                userId: m.userId,
                fullName: m.fullName,
                email: m.email,
                phone: m.phone,
              });
            }
          }
        }
        setSeetuUsers(Array.from(map.values()));
      }
    } catch {}
  }, []);

  useEffect(() => {
    loadNotifications();
    loadRecipients();
  }, [loadNotifications, loadRecipients]);

  const sentItems = useMemo(() => {
    const list = items.filter((n) => n.target !== "TO_ADMIN");
    if (audienceFilter === "ALL") return list;
    if (audienceFilter === "SELLERS") return list.filter((n) => n.target === "ALL_SELLERS" || n.target === "SINGLE_SELLER");
    if (audienceFilter === "BUYERS") return list.filter((n) => n.target === "ALL_BUYERS" || n.target === "SINGLE_BUYER");
    if (audienceFilter === "SEETU") return list.filter((n) => n.target === "ALL_SEETU" || n.target === "SINGLE_SEETU");
    return list;
  }, [items, audienceFilter]);

  const sellerInbox = useMemo(() => items.filter((n) => n.target === "TO_ADMIN"), [items]);
  const unreadInboxCount = useMemo(
    () => sellerInbox.filter((n) => !n.readBy.includes("admin")).length,
    [sellerInbox]
  );

  const needsIndividualPicker =
    target === "SINGLE_SELLER" || target === "SINGLE_BUYER" || target === "SINGLE_SEETU";

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    if (needsIndividualPicker && !selectedTargetId) {
      setError("Please select the specific recipient.");
      return;
    }

    let targetLabel = TARGET_LABELS[target];
    const targetId = needsIndividualPicker ? Number(selectedTargetId) : null;

    if (target === "SINGLE_SELLER") {
      const s = stores.find((v) => v.id === targetId);
      targetLabel = s ? `Seller: ${s.storeName}` : `Seller #${targetId}`;
    } else if (target === "SINGLE_BUYER") {
      const b = buyers.find((u) => u.id === targetId);
      targetLabel = b ? `Buyer: ${b.fullName} (${b.email})` : `Buyer #${targetId}`;
    } else if (target === "SINGLE_SEETU") {
      const su = seetuUsers.find((u) => u.userId === targetId);
      targetLabel = su ? `Seetu User: ${su.fullName} (${su.phone})` : `Seetu User #${targetId}`;
    }

    setSending(true);
    setError(null);
    try {
      const res = await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target,
          targetId,
          targetLabel,
          senderRole: "ADMIN",
          senderName: "Platform Admin",
          title: title.trim(),
          message: message.trim(),
          severity,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || "Failed to send notification");

      setComposing(false);
      setTitle("");
      setMessage("");
      setSelectedTargetId("");
      setSeverity("INFO");
      setNotice(`Notification delivered to ${targetLabel}.`);
      await loadNotifications();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSending(false);
    }
  };

  const handleMarkRead = async (id: string) => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ readerKey: "admin", id }),
    });
    await loadNotifications();
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/notifications?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    await loadNotifications();
  };

  return (
    <>
      <PageHeader
        title="Notifications & Alerts"
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadNotifications}
              disabled={loading}
              className="btn btn-secondary font-semibold flex items-center gap-1.5"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => setComposing(true)}
              className="btn btn-primary font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Send Notification / Alert</span>
            </button>
          </div>
        }
      />

      {/* Clean underline tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DCE6F5] mb-6">
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => setTab("SENT")}
            className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
              tab === "SENT"
                ? "border-[#1B6CF2] text-[#0D2459]"
                : "border-transparent text-[#64748B] hover:text-[#0D2459]"
            }`}
          >
            Sent Alerts &amp; Broadcasts ({sentItems.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("INBOX")}
            className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
              tab === "INBOX"
                ? "border-[#1B6CF2] text-[#0D2459]"
                : "border-transparent text-[#64748B] hover:text-[#0D2459]"
            }`}
          >
            Alerts from Sellers ({sellerInbox.length}
            {unreadInboxCount > 0 ? ` · ${unreadInboxCount} unread` : ""})
          </button>
        </div>

        {tab === "SENT" && (
          <select
            aria-label="Filter by audience"
            value={audienceFilter}
            onChange={(e) => setAudienceFilter(e.target.value)}
            className="input !h-8 !py-0.5 text-xs font-semibold mb-1 max-w-[180px]"
          >
            <option value="ALL">All Audiences</option>
            <option value="SELLERS">Sellers Only</option>
            <option value="BUYERS">Buyers Only</option>
            <option value="SEETU">Seetu Users Only</option>
          </select>
        )}
      </div>

      {notice && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {notice}
        </div>
      )}
      <div className="mb-4">
        <ActionError message={error} />
      </div>

      {tab === "SENT" ? (
        <div className="space-y-3">
          {loading ? (
            <div className="rounded-xl border border-[#DCE6F5] bg-white p-10 text-center text-sm text-[#64748B]">
              Loading notifications…
            </div>
          ) : sentItems.length === 0 ? (
            <div className="rounded-xl border border-[#DCE6F5] bg-white p-12 text-center">
              <p className="text-sm font-semibold text-[#0D2459]">No notifications sent yet</p>
              <p className="text-xs text-[#64748B] mt-1">
                Send targeted alerts to all sellers, specific sellers, buyers, or Seetu members.
              </p>
              <button
                type="button"
                onClick={() => setComposing(true)}
                className="btn btn-primary text-xs mt-4"
              >
                Send First Notification
              </button>
            </div>
          ) : (
            sentItems.map((n) => (
              <div
                key={n.id}
                className="rounded-xl border border-[#DCE6F5] bg-white p-5 flex items-start justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-[#1B6CF2]">
                      {n.targetLabel || TARGET_LABELS[n.target]}
                    </span>
                    <span className="text-[#CBD5E1]">·</span>
                    <span
                      className={`font-bold uppercase text-[11px] ${
                        n.severity === "URGENT"
                          ? "text-red-600"
                          : n.severity === "WARNING"
                            ? "text-amber-700"
                            : "text-[#64748B]"
                      }`}
                    >
                      {n.severity}
                    </span>
                    <span className="text-[#CBD5E1]">·</span>
                    <span className="text-[#64748B]">{new Date(n.createdAt).toLocaleString()}</span>
                  </div>
                  <h3 className="text-sm font-bold text-[#0D2459]">{n.title}</h3>
                  <p className="text-sm text-[#475569] leading-relaxed">{n.message}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(n.id)}
                  title="Delete notification"
                  className="p-2 rounded-lg text-[#94A3B8] hover:text-red-600 hover:bg-red-50 transition-colors shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {sellerInbox.length === 0 ? (
            <div className="rounded-xl border border-[#DCE6F5] bg-white p-12 text-center text-sm text-[#64748B]">
              No alerts received from sellers yet. Sellers can send alerts from their Seller Central bell icon.
            </div>
          ) : (
            sellerInbox.map((n) => {
              const unread = !n.readBy.includes("admin");
              return (
                <div
                  key={n.id}
                  className={`rounded-xl border p-5 flex items-start justify-between gap-4 ${
                    unread ? "border-[#1B6CF2]/40 bg-[#F4F8FF]" : "border-[#DCE6F5] bg-white"
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-bold text-[#0D2459]">{n.senderName}</span>
                      <span className="text-[#CBD5E1]">·</span>
                      <span
                        className={`font-bold uppercase text-[11px] ${
                          n.severity === "URGENT"
                            ? "text-red-600"
                            : n.severity === "WARNING"
                              ? "text-amber-700"
                              : "text-[#1B6CF2]"
                        }`}
                      >
                        {n.severity}
                      </span>
                      <span className="text-[#CBD5E1]">·</span>
                      <span className="text-[#64748B]">{new Date(n.createdAt).toLocaleString()}</span>
                    </div>
                    <h3 className="text-sm font-bold text-[#0D2459]">{n.title}</h3>
                    <p className="text-sm text-[#475569] leading-relaxed">{n.message}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {unread && (
                      <button
                        type="button"
                        onClick={() => handleMarkRead(n.id)}
                        className="btn btn-sm btn-secondary text-xs inline-flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Mark Read</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(n.id)}
                      title="Delete alert"
                      className="p-2 rounded-lg text-[#94A3B8] hover:text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Compose Notification Dialog */}
      <Dialog
        open={composing}
        onClose={() => setComposing(false)}
        width="md"
        title="Send Notification or Alert"
        description="Delivered immediately to the recipient's notification bell."
        footer={
          <>
            <button type="button" onClick={() => setComposing(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button
              type="submit"
              form="send-notif-form"
              disabled={sending}
              className="btn btn-primary inline-flex items-center gap-1.5"
            >
              <Send className="w-4 h-4" />
              <span>{sending ? "Sending…" : "Send Now"}</span>
            </button>
          </>
        }
      >
        <form id="send-notif-form" onSubmit={handleSend} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ntf-target" className="label">Target Audience</label>
              <select
                id="ntf-target"
                value={target}
                onChange={(e) => {
                  setTarget(e.target.value as NotificationTarget);
                  setSelectedTargetId("");
                }}
                className="input"
              >
                <option value="ALL_SELLERS">All Sellers</option>
                <option value="SINGLE_SELLER">Specific Seller</option>
                <option value="ALL_BUYERS">All Marketplace Buyers</option>
                <option value="SINGLE_BUYER">Specific Buyer</option>
                <option value="ALL_SEETU">All Seetu Users</option>
                <option value="SINGLE_SEETU">Specific Seetu User</option>
              </select>
            </div>
            <div>
              <label htmlFor="ntf-sev" className="label">Priority / Severity</label>
              <select
                id="ntf-sev"
                value={severity}
                onChange={(e) => setSeverity(e.target.value as NotificationSeverity)}
                className="input"
              >
                <option value="INFO">Info (General Notice)</option>
                <option value="WARNING">Warning (Important)</option>
                <option value="URGENT">Urgent (Action Required)</option>
              </select>
            </div>
          </div>

          {target === "SINGLE_SELLER" && (
            <div>
              <label htmlFor="ntf-seller" className="label">Select Seller Store</label>
              <select
                id="ntf-seller"
                required
                value={selectedTargetId}
                onChange={(e) => setSelectedTargetId(e.target.value)}
                className="input"
              >
                <option value="">Choose a seller…</option>
                {stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.storeName} ({s.email})
                  </option>
                ))}
              </select>
            </div>
          )}

          {target === "SINGLE_BUYER" && (
            <div>
              <label htmlFor="ntf-buyer" className="label">Select Marketplace Buyer</label>
              <select
                id="ntf-buyer"
                required
                value={selectedTargetId}
                onChange={(e) => setSelectedTargetId(e.target.value)}
                className="input"
              >
                <option value="">Choose a buyer…</option>
                {buyers.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.fullName} ({b.email})
                  </option>
                ))}
              </select>
            </div>
          )}

          {target === "SINGLE_SEETU" && (
            <div>
              <label htmlFor="ntf-seetu" className="label">Select Seetu Member</label>
              <select
                id="ntf-seetu"
                required
                value={selectedTargetId}
                onChange={(e) => setSelectedTargetId(e.target.value)}
                className="input"
              >
                <option value="">Choose a Seetu member…</option>
                {seetuUsers.map((su) => (
                  <option key={su.userId} value={su.userId}>
                    {su.fullName} ({su.phone || su.email})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label htmlFor="ntf-title" className="label">Title</label>
            <input
              id="ntf-title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Monthly Seetu Draw Reminder or Payout Schedule"
              className="input"
            />
          </div>

          <div>
            <label htmlFor="ntf-msg" className="label">Message</label>
            <textarea
              id="ntf-msg"
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your announcement or alert message…"
              className="input !h-auto min-h-[100px] py-2.5 !rounded-xl resize-y"
            />
          </div>
        </form>
      </Dialog>
    </>
  );
}
