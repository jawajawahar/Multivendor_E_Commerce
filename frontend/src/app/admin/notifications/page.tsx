"use client";

import { useState } from "react";
import { 
  Bell, 
  Check, 
  Mail, 
  MessageSquare, 
  Radio, 
  Send, 
  Smartphone, 
  Volume2 
} from "lucide-react";
import { PageHeader, Tabs } from "@/components/console/ConsoleShell";
import { Dialog } from "@/components/ui/Dialog";
import { StatusMark } from "@/components/ui/StatusMark";

interface NotificationTemplate {
  id: string;
  name: string;
  channel: "EMAIL" | "SMS" | "WHATSAPP" | "PUSH";
  trigger: string;
  subject: string;
  active: boolean;
}

interface BroadcastMessage {
  id: string;
  target: "ALL_SELLERS" | "ALL_CUSTOMERS" | "ALL_USERS";
  title: string;
  body: string;
  sentAt: string;
  deliveredCount: number;
}

export default function AdminNotificationsPage() {
  const [tab, setTab] = useState<"BROADCAST" | "TEMPLATES" | "CHANNELS">("BROADCAST");
  const [sendingBroadcast, setSendingBroadcast] = useState(false);
  const [sentSuccess, setSentSuccess] = useState(false);

  // Broadcast Form
  const [broadcastTarget, setBroadcastTarget] = useState<"ALL_SELLERS" | "ALL_CUSTOMERS" | "ALL_USERS">("ALL_SELLERS");
  const [broadcastTitle, setBroadcastTitle] = useState("");
  const [broadcastBody, setBroadcastBody] = useState("");

  const [broadcasts, setBroadcasts] = useState<BroadcastMessage[]>([
    {
      id: "BC-101",
      target: "ALL_SELLERS",
      title: "Diwali Fest Fulfillment SLA & Weekly Payout Notice",
      body: "All sellers are requested to dispatch confirmed consignments within 24 hours during the festival bonanza.",
      sentAt: "2026-11-02 09:30 AM",
      deliveredCount: 42,
    },
    {
      id: "BC-100",
      target: "ALL_CUSTOMERS",
      title: "Flash Sale Alert: 20% off all Electronics and Cameras!",
      body: "Use promo code MEGAFEST20 at checkout for instant savings across all verified Indian merchant stores.",
      sentAt: "2026-11-01 11:00 AM",
      deliveredCount: 1450,
    }
  ]);

  const [templates] = useState<NotificationTemplate[]>([
    { id: "T1", name: "Buyer Order Confirmation", channel: "EMAIL", trigger: "On Order Paid", subject: "Your Hashnate Order #{{orderId}} is Confirmed!", active: true },
    { id: "T2", name: "Package Shipped Tracking SMS", channel: "SMS", trigger: "On Consignment Dispatched", subject: "PKG-{{pkgId}} shipped via {{carrier}}. Track: {{trackingUrl}}", active: true },
    { id: "T3", name: "WhatsApp Delivery Updates", channel: "WHATSAPP", trigger: "Out For Delivery", subject: "Namaste! Your package is arriving today.", active: true },
    { id: "T4", name: "Seller Payout Settlement", channel: "EMAIL", trigger: "On Settlement Generated", subject: "Payout Statement #{{stmtId}} Disbursed to Bank Account", active: true },
    { id: "T5", name: "New Product Approval Notification", channel: "PUSH", trigger: "On Product Approved", subject: "Good news! Your product {{productName}} is now LIVE.", active: true },
  ]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastTitle.trim() || !broadcastBody.trim()) return;

    const newMsg: BroadcastMessage = {
      id: `BC-${Date.now()}`,
      target: broadcastTarget,
      title: broadcastTitle.trim(),
      body: broadcastBody.trim(),
      sentAt: "Just now",
      deliveredCount: broadcastTarget === "ALL_SELLERS" ? 42 : 1450,
    };

    setBroadcasts((prev) => [newMsg, ...prev]);
    setSendingBroadcast(false);
    setBroadcastTitle("");
    setBroadcastBody("");
    setSentSuccess(true);
    setTimeout(() => setSentSuccess(false), 3000);
  };

  return (
    <>
      <PageHeader
        title="Notifications & Communication"
        description="Broadcast system announcements to sellers and buyers, manage SMS/Email templates, and monitor automated transactional triggers."
        actions={
          <button onClick={() => setSendingBroadcast(true)} className="btn btn-primary font-bold flex items-center gap-2">
            <Radio className="w-4 h-4" /> Send Announcement Broadcast
          </button>
        }
      />

      {sentSuccess && (
        <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2 font-medium">
          <Check className="w-5 h-5 text-emerald-600 shrink-0" />
          Broadcast message successfully dispatched to all target recipients!
        </div>
      )}

      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { id: "BROADCAST", label: "Broadcast Announcements", count: broadcasts.length },
          { id: "TEMPLATES", label: "Transactional Templates", count: templates.length },
          { id: "CHANNELS", label: "Gateway Integrations" },
        ]}
      />

      {tab === "BROADCAST" && (
        <div className="space-y-4">
          {broadcasts.map((b) => (
            <div key={b.id} className="card p-5 space-y-2 border border-line">
              <div className="flex items-center justify-between">
                <span className={`text-[11px] font-bold px-2 py-0.5 rounded tracking-wider uppercase ${
                  b.target === "ALL_SELLERS" ? "bg-purple-100 text-purple-900" : "bg-emerald-100 text-emerald-900"
                }`}>
                  TARGET: {b.target.replace("_", " ")}
                </span>
                <span className="text-xs text-ink-3 font-mono">{b.sentAt}</span>
              </div>
              <h4 className="font-bold text-ink text-base">{b.title}</h4>
              <p className="text-sm text-ink-2 leading-relaxed">{b.body}</p>
              <div className="pt-2 border-t border-line flex items-center justify-between text-xs text-ink-3">
                <span>Delivered to: <strong className="text-ink font-mono">{b.deliveredCount}</strong> recipients</span>
                <span className="text-positive font-semibold flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> 100% Delivery Success
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "TEMPLATES" && (
        <div className="card overflow-hidden">
          <table className="w-full text-left border-collapse text-[14px]">
            <thead>
              <tr className="border-b border-line bg-tile/40 text-[12px] uppercase font-bold text-ink-3">
                <th className="py-3 px-4">Template Name</th>
                <th className="py-3 px-4">Channel</th>
                <th className="py-3 px-4">System Trigger Event</th>
                <th className="py-3 px-4">Subject / Message Format</th>
                <th className="py-3 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {templates.map((t) => (
                <tr key={t.id} className="hover:bg-paper/40">
                  <td className="py-3.5 px-4 font-semibold text-ink">
                    {t.name}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="font-mono text-xs font-bold bg-tile text-ink px-2 py-0.5 rounded border border-line">
                      {t.channel}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-xs font-semibold text-brand">
                    {t.trigger}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-ink-2 font-mono truncate max-w-xs">
                    {t.subject}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <StatusMark tone={t.active ? "positive" : "neutral"}>
                      {t.active ? "Active" : "Disabled"}
                    </StatusMark>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "CHANNELS" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="card p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Mail className="w-5 h-5 text-brand" />
              <h4 className="font-bold text-ink">Amazon SES / SMTP Email Gateway</h4>
            </div>
            <p className="text-xs text-ink-3">Delivers automated transactional receipts, OTP verifications, and seller notices.</p>
            <div className="text-xs bg-tile/50 p-2.5 rounded font-mono text-ink-2">
              HOST: smtp.hashnate.com · PORT: 587 (TLS Connected)
            </div>
          </div>

          <div className="card p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Smartphone className="w-5 h-5 text-emerald-600" />
              <h4 className="font-bold text-ink">WhatsApp Business Cloud API</h4>
            </div>
            <p className="text-xs text-ink-3">Live order tracking notifications and customer support conversational messaging.</p>
            <div className="text-xs bg-tile/50 p-2.5 rounded font-mono text-ink-2">
              META WABA ID: 9948201948 · STATUS: VERIFIED
            </div>
          </div>
        </div>
      )}

      {/* Broadcast Modal */}
      {sendingBroadcast && (
        <Dialog
          open
          onClose={() => setSendingBroadcast(false)}
          title="Send Marketplace Broadcast Announcement"
          description="Instant notification alert sent to seller consoles and registered buyer accounts."
          width="md"
          footer={
            <div className="flex justify-end gap-2 w-full">
              <button type="button" onClick={() => setSendingBroadcast(false)} className="btn btn-secondary">
                Cancel
              </button>
              <button form="broadcast-form" type="submit" className="btn btn-primary font-bold flex items-center gap-1.5">
                <Send className="w-4 h-4" /> Dispatch Broadcast
              </button>
            </div>
          }
        >
          <form id="broadcast-form" onSubmit={handleSend} className="space-y-4 text-left">
            <div>
              <label className="label">Target Audience</label>
              <select
                value={broadcastTarget}
                onChange={(e) => setBroadcastTarget(e.target.value as any)}
                className="input font-semibold"
              >
                <option value="ALL_SELLERS">All Active Sellers & Stores (42)</option>
                <option value="ALL_CUSTOMERS">All Registered Buyers (1,450)</option>
                <option value="ALL_USERS">Entire Marketplace Community (1,492)</option>
              </select>
            </div>

            <div>
              <label className="label">Announcement Title</label>
              <input
                required
                placeholder="e.g. Platform System Maintenance Scheduled"
                value={broadcastTitle}
                onChange={(e) => setBroadcastTitle(e.target.value)}
                className="input font-semibold"
              />
            </div>

            <div>
              <label className="label">Message Body</label>
              <textarea
                rows={4}
                required
                placeholder="Type your official announcement here…"
                value={broadcastBody}
                onChange={(e) => setBroadcastBody(e.target.value)}
                className="input"
              />
            </div>
          </form>
        </Dialog>
      )}
    </>
  );
}
