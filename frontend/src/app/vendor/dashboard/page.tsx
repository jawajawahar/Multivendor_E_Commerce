"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  CheckCircle2,
  Clock,
  DollarSign,
  Package,
  Plus,
  ShoppingBag,
  Tag,
  TrendingUp,
} from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { SellerOrder, useSeller } from "@/lib/console-state";
import { DISPUTE_STATUS, DISPUTE_TYPE_LABEL, PRODUCT_STATUS, isOpenDispute, stageOf } from "@/lib/labels";
import { formatDate, lkr } from "@/lib/format";
import { Dispute } from "@/lib/types";
import { ActionError, LoadState, PageHeader, Panel } from "@/components/console/ConsoleShell";
import { DispatchDialog } from "@/components/console/DispatchDialog";
import { Dialog } from "@/components/ui/Dialog";
import { FlowSteps } from "@/components/ui/FlowSteps";
import { StatusMark } from "@/components/ui/StatusMark";

function ReplyDialog({ dispute, onClose }: { dispute: Dispute | null; onClose: () => void }) {
  const { reload } = useSeller();
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!dispute) return null;

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api.respondDispute(dispute.id, text.trim());
      await reload();
      setText("");
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title="Reply to the buyer"
      description={`${DISPUTE_TYPE_LABEL[dispute.type] ?? dispute.type} · ${lkr(dispute.amount)} on hold`}
      footer={
        <>
          <button onClick={onClose} className="btn btn-secondary">
            Cancel
          </button>
          <button form="reply" type="submit" disabled={saving || !text.trim()} className="btn btn-primary">
            {saving ? "Sending…" : "Send reply"}
          </button>
        </>
      }
    >
      <form id="reply" onSubmit={send} className="space-y-4">
        <blockquote className="rounded-md bg-paper px-4 py-3 text-[15px]">
          <p className="font-semibold">&ldquo;{dispute.reason}&rdquo;</p>
          {dispute.description && <p className="text-ink-2 mt-1">{dispute.description}</p>}
        </blockquote>
        <div>
          <label htmlFor="reply-text" className="label">
            Your reply
          </label>
          <textarea
            id="reply-text"
            rows={4}
            required
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="input"
            placeholder="Offer a replacement, ask for photos, or explain what happened."
          />
          <p className="hint">The Hashnate admin reads both sides before deciding on a refund.</p>
        </div>
        <ActionError message={error} />
      </form>
    </Dialog>
  );
}

export default function SellerOverviewPage() {
  const { store, listings, stock, orders, settlements, disputes, loading, error, reload } = useSeller();
  const [dispatching, setDispatching] = useState<SellerOrder | null>(null);
  const [replying, setReplying] = useState<Dispute | null>(null);

  const pending = listings.filter((l) => l.status === "PENDING_APPROVAL");
  const live = listings.filter((l) => l.status === "APPROVED");
  const toShip = orders.filter((o) => stageOf(o.status) === "TO_SHIP");
  const unpaid = settlements.filter((s) => s.status !== "SETTLED");
  const openDisputes = disputes.filter((d) => isOpenDispute(d.status));

  // Compute key analytics
  const totalSalesRevenue = orders.reduce((sum, o) => sum + (o.total || 0), 0);
  const lowStockProducts = listings.filter((l) => {
    const qty = stock.get(l.id);
    return qty !== undefined && qty <= 5;
  });

  return (
    <>
      <PageHeader
        title={store?.storeName ?? "Seller Dashboard"}
        description="Comprehensive overview of your store's sales, active orders, product inventory, and customer activity."
        actions={
          <div className="flex items-center gap-2">
            <Link href="/vendor/products?add=1" className="btn btn-primary flex items-center gap-1.5">
              <Plus className="w-4 h-4" />
              <span>Add Product</span>
            </Link>
            <Link href="/vendor/orders" className="btn btn-secondary flex items-center gap-1.5">
              <Package className="w-4 h-4" />
              <span>Ship Orders</span>
            </Link>
          </div>
        }
      />

      <LoadState loading={loading} error={error} onRetry={reload}>
        {/* Metric Cards Row */}
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 mb-8">
          <div className="card p-5 bg-white border border-line shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold text-ink-3 uppercase tracking-wider">Total Sales</span>
              <div className="w-8 h-8 rounded-md bg-positive-tint text-positive flex items-center justify-center">
                <DollarSign className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-ink mt-3 num">{lkr(totalSalesRevenue)}</p>
            <p className="text-[12px] text-ink-3 mt-1 flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5 text-positive" />
              <span className="text-positive font-semibold">Across all orders</span>
            </p>
          </div>

          <div className="card p-5 bg-white border border-line shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold text-ink-3 uppercase tracking-wider">Total Orders</span>
              <div className="w-8 h-8 rounded-md bg-brand-tint text-brand flex items-center justify-center">
                <ShoppingBag className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-ink mt-3 num">{orders.length}</p>
            <p className="text-[12px] text-ink-3 mt-1">
              <span className="font-semibold text-ink num">{toShip.length}</span> awaiting dispatch
            </p>
          </div>

          <div className="card p-5 bg-white border border-line shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold text-ink-3 uppercase tracking-wider">Products</span>
              <div className="w-8 h-8 rounded-md bg-paper text-ink flex items-center justify-center">
                <Tag className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-ink mt-3 num">{listings.length}</p>
            <p className="text-[12px] text-ink-3 mt-1">
              <span className="font-semibold text-positive num">{live.length} live</span> ·{" "}
              <span className="num">{pending.length} pending</span>
            </p>
          </div>

          <div className="card p-5 bg-white border border-line shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold text-ink-3 uppercase tracking-wider">Low Stock Alerts</span>
              <div
                className={`w-8 h-8 rounded-md flex items-center justify-center ${
                  lowStockProducts.length > 0 ? "bg-warning-tint text-warning" : "bg-paper text-ink-3"
                }`}
              >
                <Boxes className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-ink mt-3 num">{lowStockProducts.length}</p>
            <p className="text-[12px] text-ink-3 mt-1">
              {lowStockProducts.length > 0 ? (
                <Link href="/vendor/inventory" className="text-warning font-semibold hover:underline">
                  Restock items &rarr;
                </Link>
              ) : (
                <span className="text-positive font-medium">All stocks healthy</span>
              )}
            </p>
          </div>
        </div>

        {/* Low Stock Warning Banner if any */}
        {lowStockProducts.length > 0 && (
          <div className="mb-6 rounded-xl border border-warning/30 bg-warning-tint/40 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-warning/20 text-warning flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <p className="font-bold text-ink">
                  {lowStockProducts.length} {lowStockProducts.length === 1 ? "product has" : "products have"} critical low stock
                </p>
                <p className="text-xs text-ink-2 mt-0.5">
                  Items below 5 units: {lowStockProducts.slice(0, 3).map((p) => p.name).join(", ")}
                  {lowStockProducts.length > 3 ? "..." : ""}
                </p>
              </div>
            </div>
            <Link href="/vendor/inventory" className="btn btn-secondary btn-sm font-semibold">
              Manage Inventory
            </Link>
          </div>
        )}

        {/* Workflow steps */}
        <FlowSteps
          title="Seller Operations Workflow"
          steps={[
            { title: "Catalog Items", actor: "You", count: listings.length, countLabel: "products", href: "/vendor/products" },
            { title: "Verification", actor: "Hashnate", count: pending.length, countLabel: "pending", href: "/vendor/products" },
            { title: "Active Catalog", actor: "Shoppers", count: live.length, countLabel: "in store" },
            {
              title: "Ship Packages",
              actor: "You",
              count: toShip.length,
              countLabel: "to ship",
              href: "/vendor/orders",
              attention: toShip.length > 0,
            },
            {
              title: "Settlements",
              actor: "Hashnate",
              count: unpaid.length,
              countLabel: unpaid.length === 1 ? "payout" : "payouts",
              href: "/vendor/payouts",
            },
          ]}
        />

        <div className="grid gap-6 lg:grid-cols-[1fr_380px] items-start mt-6">
          <div className="space-y-6">
            {/* Orders to Ship */}
            <Panel
              title="Recent Orders to Ship"
              flush
              action={
                <Link href="/vendor/orders" className="text-[14px] link font-semibold flex items-center gap-1">
                  View all <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              }
            >
              {toShip.length === 0 ? (
                <div className="px-5 py-12 text-center">
                  <CheckCircle2 className="w-10 h-10 text-positive/60 mx-auto mb-2" />
                  <p className="text-base font-bold text-ink">All caught up!</p>
                  <p className="text-sm text-ink-3 mt-1">No orders are waiting for shipping right now.</p>
                </div>
              ) : (
                <ul className="divide-y divide-line">
                  {toShip.map((o) => (
                    <li key={o.id} className="px-5 py-4 flex flex-wrap items-center gap-4 hover:bg-paper/50 transition-colors">
                      <div className="flex-1 min-w-[220px]">
                        <p className="font-semibold text-ink line-clamp-1">
                          {o.items.map((i) => `${i.name} × ${i.quantity}`).join(", ")}
                        </p>
                        <p className="t-meta mt-1">
                          <span className="font-mono text-[13px] bg-paper px-1.5 py-0.5 rounded border border-line">
                            {o.subOrderNumber}
                          </span>
                          {o.customerName ? ` · ${o.customerName}` : ""}
                          {o.placedAt ? ` · ${formatDate(o.placedAt)}` : ""}
                        </p>
                      </div>
                      <span className="num font-bold text-lg text-ink">{lkr(o.total)}</span>
                      <button onClick={() => setDispatching(o)} className="btn btn-sm btn-primary">
                        Mark as Shipped
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            {/* Buyer Disputes / Support Cases */}
            {openDisputes.length > 0 && (
              <Panel title="Customer Problems & Disputes" flush>
                <ul className="divide-y divide-line">
                  {openDisputes.map((d) => (
                    <li key={d.id} className="px-5 py-4 flex flex-wrap items-center gap-4">
                      <div className="flex-1 min-w-[220px]">
                        <p className="font-semibold text-ink">
                          {DISPUTE_TYPE_LABEL[d.type] ?? d.type}: &ldquo;{d.reason}&rdquo;
                        </p>
                        <p className="t-meta mt-0.5">
                          {lkr(d.amount)} held from your payout · {formatDate(d.createdAt)}
                        </p>
                      </div>
                      <StatusMark tone={DISPUTE_STATUS[d.status].tone}>{DISPUTE_STATUS[d.status].label}</StatusMark>
                      {d.status === "OPENED" && (
                        <button onClick={() => setReplying(d)} className="btn btn-sm btn-secondary">
                          Reply
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </Panel>
            )}
          </div>

          <div className="space-y-6">
            {/* Quick Actions Panel */}
            <Panel title="Quick Actions">
              <div className="grid grid-cols-2 gap-2 text-sm">
                <Link
                  href="/vendor/products?add=1"
                  className="card p-3 bg-paper hover:bg-white hover:border-ink transition-all text-center flex flex-col items-center justify-center gap-1.5"
                >
                  <Plus className="w-5 h-5 text-brand" />
                  <span className="font-semibold">Add Product</span>
                </Link>
                <Link
                  href="/vendor/inventory"
                  className="card p-3 bg-paper hover:bg-white hover:border-ink transition-all text-center flex flex-col items-center justify-center gap-1.5"
                >
                  <Boxes className="w-5 h-5 text-brand" />
                  <span className="font-semibold">Stock Audit</span>
                </Link>
                <Link
                  href="/vendor/promotions"
                  className="card p-3 bg-paper hover:bg-white hover:border-ink transition-all text-center flex flex-col items-center justify-center gap-1.5"
                >
                  <TrendingUp className="w-5 h-5 text-brand" />
                  <span className="font-semibold">Create Promo</span>
                </Link>
                <Link
                  href="/vendor/shipping"
                  className="card p-3 bg-paper hover:bg-white hover:border-ink transition-all text-center flex flex-col items-center justify-center gap-1.5"
                >
                  <Package className="w-5 h-5 text-brand" />
                  <span className="font-semibold">Shipment Zones</span>
                </Link>
              </div>
            </Panel>

            {/* Latest Products */}
            <Panel
              title="Your Latest Products"
              flush
              action={
                <Link href="/vendor/products" className="text-[14px] link font-semibold">
                  View all
                </Link>
              }
            >
              {listings.length === 0 ? (
                <div className="px-5 py-8 text-center">
                  <p className="text-ink-2 text-sm">You haven&rsquo;t added any products yet.</p>
                  <Link href="/vendor/products?add=1" className="btn btn-primary btn-sm mt-4">
                    Add your first product
                  </Link>
                </div>
              ) : (
                <ul className="divide-y divide-line">
                  {listings.slice(0, 5).map((l) => (
                    <li key={l.id} className="px-5 py-3 flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={l.imageUrls[0]} alt="" className="w-10 h-10 rounded object-cover bg-tile shrink-0 border border-line" />
                      <div className="flex-1 min-w-0">
                        <p className="text-[13px] font-semibold text-ink line-clamp-1">{l.name}</p>
                        <p className="text-[12px] text-ink-3 num">{lkr(l.price)}</p>
                      </div>
                      {l.status && <StatusMark tone={PRODUCT_STATUS[l.status].tone}>{PRODUCT_STATUS[l.status].label}</StatusMark>}
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
        </div>
      </LoadState>

      <DispatchDialog order={dispatching} onClose={() => setDispatching(null)} />
      <ReplyDialog dispute={replying} onClose={() => setReplying(null)} />
    </>
  );
}
