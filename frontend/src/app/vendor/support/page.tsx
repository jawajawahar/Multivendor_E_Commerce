"use client";

import { useState } from "react";
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  FileQuestion,
  Headphones,
  LifeBuoy,
  MessageSquare,
  Plus,
  Send,
  ShieldAlert,
} from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { useSeller } from "@/lib/console-state";
import { DISPUTE_STATUS, DISPUTE_TYPE_LABEL, isOpenDispute } from "@/lib/labels";
import { formatDate, lkr } from "@/lib/format";
import { Dispute } from "@/lib/types";
import { ActionError, LoadState, PageHeader } from "@/components/console/ConsoleShell";
import { Dialog } from "@/components/ui/Dialog";
import { StatusMark } from "@/components/ui/StatusMark";

interface SupportTicket {
  id: string;
  subject: string;
  category: string;
  message: string;
  status: "OPEN" | "IN_REVIEW" | "RESOLVED";
  createdAt: string;
}

const DEFAULT_TICKETS: SupportTicket[] = [
  {
    id: "TICK-901",
    subject: "Requesting Fast-Track Payout for Festive High Volume",
    category: "Payouts & Settlements",
    message: "Our festive weekend volume was 3x normal. Can our settlement cycle be expedited?",
    status: "RESOLVED",
    createdAt: "3 days ago",
  },
  {
    id: "TICK-902",
    subject: "Courier API Sync delay for PIN 600032",
    category: "Logistics & Shipping",
    message: "Auto AWB was failing for Delhivery pickup. Manual manifest created.",
    status: "OPEN",
    createdAt: "Yesterday",
  },
];

export default function SupportPage() {
  const { disputes, loading, error, reload } = useSeller();
  const [activeTab, setActiveTab] = useState<"DISPUTES" | "TICKETS" | "ANNOUNCEMENTS">("DISPUTES");
  const [tickets, setTickets] = useState<SupportTicket[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("vendor_support_tickets");
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {}
      }
    }
    return DEFAULT_TICKETS;
  });

  const [creatingTicket, setCreatingTicket] = useState(false);
  const [ticketSubject, setTicketSubject] = useState("");
  const [ticketCategory, setTicketCategory] = useState("Payouts & Finance");
  const [ticketMessage, setTicketMessage] = useState("");

  const [selectedDispute, setSelectedDispute] = useState<Dispute | null>(null);
  const [disputeReplyText, setDisputeReplyText] = useState("");
  const [submittingReply, setSubmittingReply] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleCreateTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketSubject.trim() || !ticketMessage.trim()) return;

    const newTicket: SupportTicket = {
      id: `TICK-${Math.floor(1000 + Math.random() * 9000)}`,
      subject: ticketSubject.trim(),
      category: ticketCategory,
      message: ticketMessage.trim(),
      status: "OPEN",
      createdAt: "Just now",
    };

    const updated = [newTicket, ...tickets];
    setTickets(updated);
    if (typeof window !== "undefined") {
      localStorage.setItem("vendor_support_tickets", JSON.stringify(updated));
    }
    setCreatingTicket(false);
    setTicketSubject("");
    setTicketMessage("");
    setSuccessMsg(`Support ticket ${newTicket.id} submitted to Hashnate Merchant Operations.`);
    setTimeout(() => setSuccessMsg(null), 3500);
  };

  const handleSendDisputeReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDispute || !disputeReplyText.trim()) return;

    setSubmittingReply(true);
    setReplyError(null);
    try {
      await api.respondDispute(selectedDispute.id, disputeReplyText.trim());
      await reload();
      setSelectedDispute(null);
      setDisputeReplyText("");
      setSuccessMsg("Your official response was submitted to Hashnate arbitration.");
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err) {
      setReplyError(errorMessage(err));
    } finally {
      setSubmittingReply(false);
    }
  };

  const openDisputes = disputes.filter((d) => isOpenDispute(d.status));

  return (
    <>
      <PageHeader
        title="Support, Disputes & Communication Center"
        description="Manage customer disputes and claims, contact Hashnate merchant desk, or read seller announcements."
        actions={
          <button onClick={() => setCreatingTicket(true)} className="btn btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" />
            <span>Raise Support Ticket</span>
          </button>
        }
      />

      {successMsg && (
        <div className="mb-6 rounded-lg border border-positive/30 bg-positive-tint px-5 py-3 font-semibold text-positive flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{successMsg}</span>
        </div>
      )}

      <LoadState loading={loading} error={error} onRetry={reload}>
        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-line mb-6">
          <button
            onClick={() => setActiveTab("DISPUTES")}
            className={`pb-3 px-4 font-bold text-sm border-b-2 flex items-center gap-2 transition-all ${
              activeTab === "DISPUTES"
                ? "border-brand text-brand"
                : "border-transparent text-ink-3 hover:text-ink"
            }`}
          >
            <span>Customer Disputes</span>
            {openDisputes.length > 0 && (
              <span className="w-5 h-5 rounded-full bg-critical text-white text-[11px] font-bold flex items-center justify-center">
                {openDisputes.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab("TICKETS")}
            className={`pb-3 px-4 font-bold text-sm border-b-2 transition-all ${
              activeTab === "TICKETS"
                ? "border-brand text-brand"
                : "border-transparent text-ink-3 hover:text-ink"
            }`}
          >
            Merchant Support Tickets ({tickets.length})
          </button>

          <button
            onClick={() => setActiveTab("ANNOUNCEMENTS")}
            className={`pb-3 px-4 font-bold text-sm border-b-2 transition-all ${
              activeTab === "ANNOUNCEMENTS"
                ? "border-brand text-brand"
                : "border-transparent text-ink-3 hover:text-ink"
            }`}
          >
            Marketplace Announcements
          </button>
        </div>

        {/* Disputes View */}
        {activeTab === "DISPUTES" && (
          <div className="space-y-4">
            {disputes.length === 0 ? (
              <div className="card p-12 text-center text-ink-3 border border-line">
                <CheckCircle2 className="w-10 h-10 text-positive/60 mx-auto mb-2" />
                <p className="font-bold text-ink text-base">No Buyer Disputes</p>
                <p className="text-sm mt-1">Your store has a 100% dispute-free record. Keep up the high fulfillment standard!</p>
              </div>
            ) : (
              disputes.map((d) => (
                <div key={d.id} className="card p-5 border border-line">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-ink text-base">
                          {DISPUTE_TYPE_LABEL[d.type] ?? d.type}
                        </span>
                        <StatusMark tone={DISPUTE_STATUS[d.status].tone}>
                          {DISPUTE_STATUS[d.status].label}
                        </StatusMark>
                      </div>
                      <p className="text-xs text-ink-3 mt-1">
                        Reported on {formatDate(d.createdAt)} · Amount on hold:{" "}
                        <span className="font-bold text-ink num">{lkr(d.amount)}</span>
                      </p>
                      <blockquote className="mt-3 bg-paper p-3 rounded-md text-sm text-ink-2">
                        <p className="font-semibold text-ink">&ldquo;{d.reason}&rdquo;</p>
                        {d.description && <p className="mt-1 text-xs">{d.description}</p>}
                      </blockquote>
                    </div>

                    {d.status === "OPENED" && (
                      <button
                        onClick={() => {
                          setSelectedDispute(d);
                          setDisputeReplyText("");
                        }}
                        className="btn btn-secondary btn-sm flex items-center gap-1.5 font-bold"
                      >
                        <MessageSquare className="w-4 h-4" /> Reply to Buyer & Admin
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Tickets View */}
        {activeTab === "TICKETS" && (
          <div className="card border border-line overflow-hidden">
            <div className="p-4 border-b border-line flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm text-ink">Support Cases with Hashnate Desk</h3>
                <p className="text-xs text-ink-3">Turnaround time: Under 4 hours on business days.</p>
              </div>
              <button
                onClick={() => setCreatingTicket(true)}
                className="btn btn-secondary btn-sm flex items-center gap-1 font-semibold"
              >
                <Plus className="w-3.5 h-3.5" /> New Ticket
              </button>
            </div>

            <div className="divide-y divide-line">
              {tickets.map((t) => (
                <div key={t.id} className="p-4 flex items-center justify-between gap-4 hover:bg-paper/30">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-brand bg-brand-tint px-2 py-0.5 rounded">
                        {t.id}
                      </span>
                      <p className="font-bold text-sm text-ink">{t.subject}</p>
                    </div>
                    <p className="text-xs text-ink-3 mt-1">{t.category} · Submitted {t.createdAt}</p>
                    <p className="text-xs text-ink-2 mt-1 line-clamp-1">&ldquo;{t.message}&rdquo;</p>
                  </div>
                  <span
                    className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                      t.status === "RESOLVED"
                        ? "bg-positive-tint text-positive"
                        : "bg-warning-tint text-warning"
                    }`}
                  >
                    {t.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Announcements View */}
        {activeTab === "ANNOUNCEMENTS" && (
          <div className="space-y-4">
            <div className="card p-5 border border-line bg-paper/40">
              <div className="flex items-center gap-2 text-brand font-bold text-sm mb-1">
                <Bell className="w-4 h-4" /> Marketplace Festival Rush Preparation
              </div>
              <p className="text-sm text-ink-2">
                We are experiencing 250% higher shopper traffic across Electronics & Cameras. Ensure your inventory is verified and dispatch orders within 24 hours to maintain your Fast Shipper badge.
              </p>
              <p className="text-xs text-ink-3 mt-2">Posted by Hashnate Merchant Ops · 2 days ago</p>
            </div>

            <div className="card p-5 border border-line">
              <div className="flex items-center gap-2 text-ink font-bold text-sm mb-1">
                <ShieldAlert className="w-4 h-4" /> Next-Day Settlements Policy Update
              </div>
              <p className="text-sm text-ink-2">
                Verified sellers with dispute rates &lt;1% now qualify for T+1 settlement cycles automatically upon delivery confirmation.
              </p>
              <p className="text-xs text-ink-3 mt-2">Posted by Hashnate Financial Operations · 1 week ago</p>
            </div>
          </div>
        )}
      </LoadState>

      {/* Raise Support Ticket Dialog */}
      {creatingTicket && (
        <Dialog
          open
          onClose={() => setCreatingTicket(false)}
          title="Raise Support Request to Admin"
          description="Send an inquiry to Hashnate Merchant Support."
          footer={
            <>
              <button onClick={() => setCreatingTicket(false)} className="btn btn-secondary">
                Cancel
              </button>
              <button form="ticket-form" type="submit" className="btn btn-primary font-bold">
                Submit Request
              </button>
            </>
          }
        >
          <form id="ticket-form" onSubmit={handleCreateTicket} className="space-y-4">
            <div>
              <label className="label">Category</label>
              <select
                value={ticketCategory}
                onChange={(e) => setTicketCategory(e.target.value)}
                className="input font-medium"
              >
                <option value="Payouts & Finance">Payouts & Finance</option>
                <option value="Product Approval & Catalog">Product Approval & Catalog</option>
                <option value="Logistics & Shipping">Logistics & Shipping</option>
                <option value="Store Verification / KYC">Store Verification / KYC</option>
                <option value="Technical Bug / Issue">Technical Bug / Issue</option>
              </select>
            </div>
            <div>
              <label className="label">Subject Line</label>
              <input
                type="text"
                required
                value={ticketSubject}
                onChange={(e) => setTicketSubject(e.target.value)}
                placeholder="Brief summary of your query"
                className="input"
              />
            </div>
            <div>
              <label className="label">Detailed Explanation</label>
              <textarea
                rows={4}
                required
                value={ticketMessage}
                onChange={(e) => setTicketMessage(e.target.value)}
                placeholder="Provide relevant order numbers, SKU details, or error messages..."
                className="input"
              />
            </div>
          </form>
        </Dialog>
      )}

      {/* Reply to Dispute Dialog */}
      {selectedDispute && (
        <Dialog
          open
          onClose={() => setSelectedDispute(null)}
          title="Respond to Buyer Dispute"
          description={`${DISPUTE_TYPE_LABEL[selectedDispute.type] ?? selectedDispute.type} · ${lkr(selectedDispute.amount)} held`}
          footer={
            <>
              <button onClick={() => setSelectedDispute(null)} className="btn btn-secondary">
                Cancel
              </button>
              <button
                form="dispute-response-form"
                type="submit"
                disabled={submittingReply}
                className="btn btn-primary font-bold"
              >
                {submittingReply ? "Submitting…" : "Send Reply"}
              </button>
            </>
          }
        >
          <form id="dispute-response-form" onSubmit={handleSendDisputeReply} className="space-y-4">
            <blockquote className="bg-paper p-3 rounded text-sm text-ink-2">
              <p className="font-bold text-ink">&ldquo;{selectedDispute.reason}&rdquo;</p>
              {selectedDispute.description && <p className="text-xs mt-1">{selectedDispute.description}</p>}
            </blockquote>
            <div>
              <label className="label">Your Merchant Statement</label>
              <textarea
                rows={4}
                required
                value={disputeReplyText}
                onChange={(e) => setDisputeReplyText(e.target.value)}
                placeholder="Provide tracking proofs, dispatch photos, or offer resolution..."
                className="input"
              />
            </div>
            <ActionError message={replyError} />
          </form>
        </Dialog>
      )}
    </>
  );
}

