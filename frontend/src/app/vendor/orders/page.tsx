"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Clock,
  FileText,
  Package,
  Printer,
  Search,
  Tag,
  Truck,
} from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { SellerOrder, useSeller } from "@/lib/console-state";
import { SELLER_STAGE, Stage, stageOf } from "@/lib/labels";
import { formatDate, lkr } from "@/lib/format";
import { ActionError, LoadState, PageHeader, Tabs } from "@/components/console/ConsoleShell";
import { DispatchDialog } from "@/components/console/DispatchDialog";
import { Dialog } from "@/components/ui/Dialog";
import { StatusMark } from "@/components/ui/StatusMark";

type Filter = "ALL" | Stage;

function InvoiceModal({ order, onClose }: { order: SellerOrder | null; onClose: () => void }) {
  const { store } = useSeller();
  if (!order) return null;

  const invoiceNumber = `INV-${order.subOrderNumber}`;
  const subtotal = order.items.reduce((sum, i) => sum + i.lineTotal, 0);
  const tax = Math.round(subtotal * 0.18); // 18% standard GST

  const handlePrint = () => {
    window.print();
  };

  return (
    <Dialog
      open
      onClose={onClose}
      width="lg"
      title={`Tax Invoice · ${invoiceNumber}`}
      description="Official commercial tax invoice for the buyer's shipment."
      footer={
        <>
          <button onClick={onClose} className="btn btn-secondary">
            Close
          </button>
          <button onClick={handlePrint} className="btn btn-primary flex items-center gap-1.5 font-bold">
            <Printer className="w-4 h-4" />
            <span>Print Invoice</span>
          </button>
        </>
      }
    >
      <div id="printable-invoice" className="p-6 bg-white border border-line rounded-xl space-y-6 text-sm text-ink print:p-0 print:border-none">
        {/* Header */}
        <div className="flex justify-between items-start border-b border-line pb-4">
          <div>
            <h2 className="text-xl font-display font-extrabold text-ink">{store?.storeName ?? "Hashnate Seller"}</h2>
            <p className="text-xs text-ink-3 mt-1">Authorized Marketplace Seller</p>
            <p className="text-xs text-ink-3">GSTIN: 33AABCP1234F1Z8</p>
          </div>
          <div className="text-right">
            <span className="font-mono text-xs font-bold bg-paper px-2 py-1 rounded border border-line">
              TAX INVOICE
            </span>
            <p className="font-mono text-xs font-bold text-ink mt-2">{invoiceNumber}</p>
            <p className="text-xs text-ink-3 mt-0.5">Date: {order.placedAt ? formatDate(order.placedAt) : "Today"}</p>
          </div>
        </div>

        {/* Addresses */}
        <div className="grid grid-cols-2 gap-4 text-xs">
          <div>
            <p className="font-bold text-ink uppercase tracking-wider text-[11px] mb-1">Sold By:</p>
            <p className="font-semibold text-ink">{store?.storeName}</p>
            <p className="text-ink-3 mt-0.5">{store?.description || "Electronics & Consumer Goods"}</p>
            <p className="text-ink-3">Chennai, Tamil Nadu, India</p>
          </div>
          <div>
            <p className="font-bold text-ink uppercase tracking-wider text-[11px] mb-1">Billing & Shipping To:</p>
            <p className="font-semibold text-ink">{order.customerName || "Customer"}</p>
            <p className="text-ink-3 mt-0.5">{order.shippingAddress || "Standard Delivery Address"}</p>
          </div>
        </div>

        {/* Line Items */}
        <div className="border border-line rounded-lg overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-paper border-b border-line font-bold uppercase text-ink-3">
                <th className="py-2.5 px-3">Item Description</th>
                <th className="py-2.5 px-3 text-center">Qty</th>
                <th className="py-2.5 px-3 text-right">Price</th>
                <th className="py-2.5 px-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {order.items.map((item) => (
                <tr key={item.id}>
                  <td className="py-2.5 px-3 font-medium text-ink">{item.name}</td>
                  <td className="py-2.5 px-3 text-center num">{item.quantity}</td>
                  <td className="py-2.5 px-3 text-right num">{lkr(item.unitPrice)}</td>
                  <td className="py-2.5 px-3 text-right font-bold num">{lkr(item.lineTotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Financial Summary */}
        <div className="flex justify-end text-xs">
          <div className="w-64 space-y-1.5">
            <div className="flex justify-between">
              <span className="text-ink-3">Items Subtotal:</span>
              <span className="font-bold text-ink num">{lkr(subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-3">Included GST (18%):</span>
              <span className="text-ink-3 num">{lkr(tax)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-3">Shipping Charge:</span>
              <span className="text-positive font-bold">FREE</span>
            </div>
            <div className="pt-2 border-t border-line flex justify-between text-sm">
              <span className="font-extrabold text-ink">Total Paid:</span>
              <span className="font-extrabold text-ink num text-base">{lkr(order.total)}</span>
            </div>
          </div>
        </div>

        <p className="text-[11px] text-ink-4 text-center border-t border-line/60 pt-3">
          This is a computer generated invoice and does not require a physical signature.
        </p>
      </div>
    </Dialog>
  );
}

function ShippingLabelModal({ order, onClose }: { order: SellerOrder | null; onClose: () => void }) {
  const { store } = useSeller();
  if (!order) return null;

  const awb = `AWB-88${order.id}492X`;

  return (
    <Dialog
      open
      onClose={onClose}
      title="Shipping Manifest & Courier Box Label"
      description="Attach this printable barcode manifest on the shipping container."
      footer={
        <>
          <button onClick={onClose} className="btn btn-secondary">
            Close
          </button>
          <button onClick={() => window.print()} className="btn btn-primary flex items-center gap-1.5 font-bold">
            <Printer className="w-4 h-4" />
            <span>Print Label</span>
          </button>
        </>
      }
    >
      <div className="p-6 bg-white border-2 border-dashed border-ink/40 rounded-xl space-y-4 text-ink font-sans text-xs">
        <div className="flex justify-between items-center border-b-2 border-ink pb-3">
          <div>
            <h3 className="font-black text-lg tracking-tight">BLUE DART EXPRESS</h3>
            <p className="text-[10px] text-ink-3">Surface & Air Priority Cargo</p>
          </div>
          <span className="font-mono text-sm font-black border-2 border-ink px-2.5 py-1">
            STANDARD
          </span>
        </div>

        {/* Simulated Barcode */}
        <div className="text-center py-2 bg-paper rounded border border-line">
          <div className="h-10 mx-auto max-w-[280px] flex items-center justify-center gap-1">
            {[2, 1, 3, 1, 4, 1, 2, 3, 1, 4, 2, 1, 3, 2, 1, 4, 2, 3, 1].map((w, i) => (
              <div key={i} style={{ width: `${w * 3}px` }} className="h-9 bg-ink" />
            ))}
          </div>
          <p className="font-mono font-bold tracking-widest text-xs mt-1">{awb}</p>
        </div>

        <div className="grid grid-cols-2 gap-4 border-t-2 border-ink pt-3">
          <div>
            <p className="font-bold text-[10px] uppercase text-ink-3">SHIP FROM (VENDOR):</p>
            <p className="font-bold text-sm">{store?.storeName}</p>
            <p className="text-ink-2 mt-0.5">Plot 42, Electronics Hub, Guindy</p>
            <p className="text-ink-2">Chennai, TN - 600032</p>
            <p className="text-ink-3 mt-1 font-mono">PH: +91 98400 12345</p>
          </div>

          <div>
            <p className="font-bold text-[10px] uppercase text-ink-3">DELIVER TO (BUYER):</p>
            <p className="font-bold text-sm text-ink">{order.customerName || "Customer"}</p>
            <p className="text-ink-2 mt-0.5 line-clamp-3">{order.shippingAddress || "Delivery Address"}</p>
          </div>
        </div>

        <div className="border-t border-line pt-2 flex justify-between text-[11px] text-ink-3">
          <span>Order: <strong className="text-ink font-mono">{order.subOrderNumber}</strong></span>
          <span>Packages: <strong className="text-ink">1 of 1 (0.8 kg)</strong></span>
        </div>
      </div>
    </Dialog>
  );
}

export default function SellerOrdersPage() {
  const { orders, loading, error, reload } = useSeller();
  const [filter, setFilter] = useState<Filter>("TO_SHIP");
  const [dispatching, setDispatching] = useState<SellerOrder | null>(null);
  const [viewInvoice, setViewInvoice] = useState<SellerOrder | null>(null);
  const [viewLabel, setViewLabel] = useState<SellerOrder | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const count = (s: Stage) => orders.filter((o) => stageOf(o.status) === s).length;
  const shown = filter === "ALL" ? orders : orders.filter((o) => stageOf(o.status) === filter);

  const markDelivered = async (o: SellerOrder) => {
    setBusy(o.id);
    setActionError(null);
    try {
      await api.setSubOrderStatus(o.id, "DELIVERED");
      await reload();
    } catch (e) {
      setActionError(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const markPacked = async (o: SellerOrder) => {
    setBusy(o.id);
    setActionError(null);
    try {
      await api.setSubOrderStatus(o.id, "READY_PACKED");
      await reload();
    } catch (e) {
      setActionError(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <PageHeader
        title="Order Management & Dispatch Control"
        description="Process orders received across all marketplace buyers, print official tax invoices and courier packing labels, and confirm deliveries."
      />

      <Tabs
        value={filter}
        onChange={setFilter}
        items={[
          { id: "TO_SHIP", label: "To ship", count: count("TO_SHIP") },
          { id: "SHIPPED", label: "Shipped", count: count("SHIPPED") },
          { id: "DELIVERED", label: "Delivered", count: count("DELIVERED") },
          { id: "ALL", label: "All orders", count: orders.length },
        ]}
      />

      <div className="mb-4">
        <ActionError message={actionError} />
      </div>

      <LoadState loading={loading} error={error} onRetry={reload}>
        <div className="card overflow-x-auto border border-line">
          {shown.length === 0 ? (
            <p className="px-5 py-14 text-center text-ink-3">
              {filter === "TO_SHIP" ? "Nothing to ship right now." : "No orders in this view."}
            </p>
          ) : (
            <table className="data-table min-w-[940px]">
              <thead>
                <tr>
                  <th>Order & Date</th>
                  <th>Products Ordered</th>
                  <th>Customer & Destination</th>
                  <th className="text-right">Total Amount</th>
                  <th>Status & Courier</th>
                  <th className="text-right">Documents & Dispatch</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((o) => {
                  const stage = stageOf(o.status);
                  return (
                    <tr key={o.id} className="hover:bg-slate-50/70 transition-colors">
                      <td>
                        <span className="font-mono text-xs font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-200 whitespace-nowrap inline-block">
                          {o.subOrderNumber}
                        </span>
                        {o.placedAt && <p className="text-xs text-slate-500 mt-1">{formatDate(o.placedAt)}</p>}
                      </td>
                      <td className="max-w-[240px]">
                        {o.items.map((i) => (
                          <p key={i.id} className="font-semibold text-slate-900 text-sm line-clamp-1">
                            {i.name} <span className="num text-slate-500 font-normal">× {i.quantity}</span>
                          </p>
                        ))}
                      </td>
                      <td className="max-w-[220px]">
                        <p className="font-semibold text-slate-900 text-sm">{o.customerName ?? "Customer"}</p>
                        {o.shippingAddress && <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{o.shippingAddress}</p>}
                      </td>
                      <td className="text-right num">
                        <p className="font-bold text-slate-900 text-sm">{lkr(o.total)}</p>
                        {o.vendorEarnings > 0 && (
                          <p className="text-xs mt-0.5 whitespace-nowrap text-emerald-700 font-semibold">
                            Net: {lkr(o.vendorEarnings)}
                          </p>
                        )}
                      </td>
                      <td>
                        {o.status === "CONFIRMED" || o.status === "PENDING_PAYMENT" ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                            <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            Awaiting Admin Route
                          </span>
                        ) : o.status === "PROCESSING" ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-800 border border-blue-200">
                            <Package className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                            Routed · Prepare & Pack
                          </span>
                        ) : o.status === "READY_PACKED" ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
                            <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                            Packed · Ready to Ship
                          </span>
                        ) : o.status === "SHIPPED" ? (
                          <div>
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-sky-50 text-sky-800 border border-sky-200">
                              <Truck className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                              In Transit · {o.carrier || "Courier"}
                            </span>
                            {o.trackingNumber && (
                              <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                                AWB: {o.trackingNumber}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            Delivered
                          </span>
                        )}
                      </td>
                      <td className="text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Print Invoice button */}
                          <button
                            onClick={() => setViewInvoice(o)}
                            title="Print Tax Invoice"
                            className="btn btn-sm btn-ghost p-1.5 text-ink-2 hover:text-ink hover:bg-paper"
                          >
                            <FileText className="w-4 h-4" />
                          </button>

                          {/* Print Shipping Label button */}
                          <button
                            onClick={() => setViewLabel(o)}
                            title="Print Courier Shipping Label"
                            className="btn btn-sm btn-ghost p-1.5 text-ink-2 hover:text-ink hover:bg-paper"
                          >
                            <Tag className="w-4 h-4" />
                          </button>

                          {/* Step 1: When waiting for Admin to route */}
                          {(o.status === "CONFIRMED" || o.status === "PENDING_PAYMENT") && (
                            <span className="text-xs text-slate-400 italic px-2 py-1">
                              Waiting for Admin Route
                            </span>
                          )}

                          {/* Step 2: Routed by Admin -> Seller prepares & packs */}
                          {o.status === "PROCESSING" && (
                            <button
                              onClick={() => markPacked(o)}
                              disabled={busy === o.id}
                              className="btn btn-sm btn-primary font-bold flex items-center gap-1 text-xs"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {busy === o.id ? "Saving…" : "Mark Packed & Ready"}
                            </button>
                          )}

                          {/* Step 3: Packed -> Seller ships with courier */}
                          {o.status === "READY_PACKED" && (
                            <button
                              onClick={() => setDispatching(o)}
                              className="btn btn-sm btn-primary font-bold flex items-center gap-1 text-xs"
                            >
                              <Truck className="w-3.5 h-3.5" />
                              Dispatch / Ship
                            </button>
                          )}

                          {/* Step 4: In Transit -> Mark Delivered */}
                          {o.status === "SHIPPED" && (
                            <button
                              onClick={() => markDelivered(o)}
                              disabled={busy === o.id}
                              className="btn btn-sm btn-secondary font-semibold text-xs"
                            >
                              {busy === o.id ? "Saving…" : "Confirm Delivery"}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </LoadState>

      <DispatchDialog order={dispatching} onClose={() => setDispatching(null)} />
      <InvoiceModal order={viewInvoice} onClose={() => setViewInvoice(null)} />
      <ShippingLabelModal order={viewLabel} onClose={() => setViewLabel(null)} />
    </>
  );
}
