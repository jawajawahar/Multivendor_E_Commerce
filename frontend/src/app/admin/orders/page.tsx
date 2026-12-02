"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileText,
  Package,
  Printer,
  Search,
  Send,
  Store,
  Truck,
  User,
} from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { useAdmin } from "@/lib/console-state";
import { formatDate, lkr } from "@/lib/format";
import { ORDER_STATUS_INFO, SELLER_STAGE, stageOf } from "@/lib/labels";
import { OrderStatus, SubOrder, Vendor } from "@/lib/types";
import { ActionError, LoadState, PageHeader, Tabs } from "@/components/console/ConsoleShell";
import { DispatchDialog } from "@/components/console/DispatchDialog";
import { Dialog } from "@/components/ui/Dialog";
import { StatusMark } from "@/components/ui/StatusMark";

type OrderFilter = "ALL" | "TO_ROUTE" | "PROCESSING" | "READY_PACKED" | "SHIPPED" | "DELIVERED" | "CANCELLED";

// ─── Lifecycle Stepper ────────────────────────────────────────────────────────

function OrderLifecycleStepper({
  status,
  carrier,
  trackingNumber,
}: {
  status: OrderStatus;
  carrier?: string;
  trackingNumber?: string;
}) {
  const steps = [
    { key: "PLACED", label: "Order Placed", desc: "Paid by buyer" },
    { key: "ROUTED", label: "Routed to Store", desc: "Admin routed" },
    { key: "PACKING", label: "Seller Packing", desc: "Package prepared" },
    { key: "SHIPPED", label: "In Transit", desc: carrier ? `${carrier} ${trackingNumber ? `· #${trackingNumber}` : ""}` : "Dispatched" },
    { key: "DELIVERED", label: "Delivered", desc: "Handed over to buyer" },
  ];

  let currentStep = 0;
  if (status === "CONFIRMED" || status === "PENDING_PAYMENT") currentStep = 1;
  else if (status === "PROCESSING") currentStep = 2;
  else if (status === "READY_PACKED") currentStep = 3;
  else if (status === "SHIPPED") currentStep = 4;
  else if (status === "DELIVERED" || status === "COMPLETED") currentStep = 5;

  return (
    <div className="py-4 px-5 bg-gradient-to-r from-[#EAF2FF]/60 via-[#F4F7FC]/80 to-white rounded-xl border border-[#DCE6F5]">
      <p className="text-[11px] font-bold text-[#64748B] uppercase tracking-wider mb-3">
        Real-Time Seller Fulfillment Lifecycle
      </p>
      <div className="grid grid-cols-5 gap-2 text-center relative">
        {steps.map((st, i) => {
          const stepNum = i + 1;
          const isDone = currentStep >= stepNum;
          const isCurrent = currentStep === stepNum;
          return (
            <div key={st.key} className="flex flex-col items-center relative">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold mb-1.5 transition-all ${
                  isDone
                    ? "bg-[#1B6CF2] text-white shadow-xs ring-4 ring-[#1B6CF2]/15"
                    : "bg-white text-[#8FA5C0] border border-[#DCE6F5]"
                }`}
              >
                {isDone ? <Check className="w-4 h-4 stroke-[2.5]" /> : stepNum}
              </div>
              <p className={`text-[12px] font-bold ${isCurrent ? "text-[#1B6CF2]" : isDone ? "text-[#0D2459]" : "text-[#8FA5C0]"}`}>
                {st.label}
              </p>
              <p className="text-[10.5px] text-[#64748B] line-clamp-1 mt-0.5">{st.desc}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Route Order Modal ────────────────────────────────────────────────────────

function RouteOrderModal({
  order,
  stores,
  onClose,
  onRouted,
}: {
  order: SubOrder | null;
  stores: Vendor[];
  onClose: () => void;
  onRouted: () => Promise<void> | void;
}) {
  const [selectedVendorId, setSelectedVendorId] = useState<number>(order?.vendorId ?? 0);
  const [routing, setRouting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeStores = useMemo(() => stores.filter((s) => s.status === "ACTIVE"), [stores]);

  if (!order) return null;

  const handleRoute = async () => {
    setRouting(true);
    setError(null);
    try {
      await api.setSubOrderStatus(order.id, "PROCESSING", undefined, undefined, selectedVendorId);
      if (onRouted) await onRouted();
      onClose();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setRouting(false);
    }
  };

  const storeObj = stores.find((s) => s.id === selectedVendorId);

  return (
    <Dialog
      open
      onClose={onClose}
      title="Route Consignment to Seller Store"
      description={`Review and assign package ${order.subOrderNumber} to the responsible merchant store.`}
      width="md"
      footer={
        <>
          <button type="button" onClick={onClose} className="btn btn-secondary">
            Cancel
          </button>
          <button
            type="button"
            onClick={handleRoute}
            disabled={routing || !selectedVendorId}
            className="btn btn-primary flex items-center gap-1.5 font-bold"
          >
            <Send className="w-4 h-4" />
            {routing ? "Routing…" : "Confirm & Route to Store"}
          </button>
        </>
      }
    >
      <div className="space-y-4 text-ink">
        <div className="rounded-xl bg-[#F7FAFE] border border-[#DCE6F5] p-4 space-y-2 text-xs">
          <div className="flex justify-between">
            <span className="text-[#64748B]">Consignment ID:</span>
            <span className="font-mono font-bold text-[#0D2459]">{order.subOrderNumber}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#64748B]">Master Order ID:</span>
            <span className="font-mono text-[#0D2459]">ORD-{order.orderId}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#64748B]">Consignment Value:</span>
            <span className="font-bold text-[#0D2459] num">{lkr(order.total)}</span>
          </div>
        </div>

        <div>
          <label className="text-xs font-bold text-[#0D2459] uppercase tracking-wider block mb-1.5">
            Select Seller Store to Fulfill:
          </label>
          <select
            value={selectedVendorId}
            onChange={(e) => setSelectedVendorId(Number(e.target.value))}
            className="input w-full font-semibold"
          >
            {activeStores.map((s) => (
              <option key={s.id} value={s.id}>
                {s.storeName} {s.platformOwned ? "(Hashnate Official Store)" : `(Store #${s.id})`}
              </option>
            ))}
          </select>
          <p className="text-[12px] text-[#64748B] mt-1.5">
            The assigned shop owner will immediately see this order in their seller portal to begin preparation, packaging, and dispatch.
          </p>
        </div>

        <div className="border border-[#DCE6F5] rounded-xl p-3.5 bg-white space-y-2">
          <p className="text-xs font-bold text-[#64748B] uppercase tracking-wider">
            Items to Fulfill ({order.items.length}):
          </p>
          <div className="divide-y divide-[#EEF3FA] text-xs">
            {order.items.map((item) => (
              <div key={item.id} className="py-2 flex justify-between items-center">
                <div>
                  <p className="font-semibold text-[#0D2459]">{item.name}</p>
                  <p className="text-[11px] text-[#64748B] font-mono">SKU: {item.sku || "—"} · Qty: {item.quantity}</p>
                </div>
                <span className="font-bold text-[#0D2459] num">{lkr(item.lineTotal)}</span>
              </div>
            ))}
          </div>
        </div>

        <ActionError message={error} />
      </div>
    </Dialog>
  );
}

// ─── Main Admin Orders Page ───────────────────────────────────────────────────

export default function AdminOrdersPage() {
  const { subOrders: orders, stores, platformStore, storeName, loading, error, reload } = useAdmin();
  const [filter, setFilter] = useState<OrderFilter>("ALL");
  const [search, setSearch] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<SubOrder | null>(null);
  const [showInvoice, setShowInvoice] = useState<SubOrder | null>(null);
  const [showLabel, setShowLabel] = useState<SubOrder | null>(null);
  const [routingOrder, setRoutingOrder] = useState<SubOrder | null>(null);
  const [dispatching, setDispatching] = useState<SubOrder | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const markDelivered = async (o: SubOrder) => {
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

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const matchFilter =
        filter === "ALL" ||
        (filter === "TO_ROUTE" && (o.status === "CONFIRMED" || o.status === "PENDING_PAYMENT")) ||
        (filter === "PROCESSING" && o.status === "PROCESSING") ||
        (filter === "READY_PACKED" && o.status === "READY_PACKED") ||
        (filter === "SHIPPED" && o.status === "SHIPPED") ||
        (filter === "DELIVERED" && (o.status === "DELIVERED" || o.status === "COMPLETED")) ||
        (filter === "CANCELLED" && (o.status === "CANCELLED" || o.status === "RETURN_REFUNDED"));

      const q = search.toLowerCase().trim();
      const matchSearch =
        !q ||
        String(o.id).includes(q) ||
        String(o.orderId).includes(q) ||
        storeName(o.vendorId).toLowerCase().includes(q) ||
        o.items.some((l) => l.name.toLowerCase().includes(q) || (l.sku && l.sku.toLowerCase().includes(q)));

      return matchFilter && matchSearch;
    });
  }, [orders, filter, search, storeName]);

  const counts = useMemo(() => ({
    all: orders.length,
    toRoute: orders.filter((o) => o.status === "CONFIRMED" || o.status === "PENDING_PAYMENT").length,
    processing: orders.filter((o) => o.status === "PROCESSING").length,
    readyPacked: orders.filter((o) => o.status === "READY_PACKED").length,
    shipped: orders.filter((o) => o.status === "SHIPPED").length,
    delivered: orders.filter((o) => o.status === "DELIVERED" || o.status === "COMPLETED").length,
    cancelled: orders.filter((o) => o.status === "CANCELLED" || o.status === "RETURN_REFUNDED").length,
  }), [orders]);

  const exportCSV = () => {
    const headers = "Consignment ID,Master Order ID,Seller Store,Status,Items,Commission,Total\n";
    const rows = filteredOrders.map((o) =>
      `${o.subOrderNumber},ORD-${o.orderId},"${storeName(o.vendorId)}",${o.status},${o.items.length},${o.commission},${o.total}`
    ).join("\n");
    const blob = new Blob([headers + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `marketplace_orders_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <>
      <PageHeader
        title="Order Routing & Seller Fulfillment Tracking"
        description="Receive incoming orders from buyers, route consignments to the appropriate merchant stores, and track seller packaging, dispatch, and final delivery in real-time."
        actions={
          <button onClick={exportCSV} className="btn btn-secondary flex items-center gap-2">
            <Download className="w-4 h-4" /> Export CSV
          </button>
        }
      />

      {/* Filter Tabs */}
      <Tabs
        value={filter}
        onChange={setFilter}
        items={[
          { id: "ALL", label: "All Orders", count: counts.all },
          { id: "TO_ROUTE", label: "To Route (Needs Admin)", count: counts.toRoute },
          { id: "PROCESSING", label: "Seller Packing", count: counts.processing },
          { id: "READY_PACKED", label: "Packed & Ready", count: counts.readyPacked },
          { id: "SHIPPED", label: "Shipped & In Transit", count: counts.shipped },
          { id: "DELIVERED", label: "Delivered", count: counts.delivered },
        ]}
      />

      {/* Search Bar */}
      <div className="mb-6 flex gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-ink-3 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by package ID, master order, store, product or SKU…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-10"
          />
        </div>
      </div>

      <div className="mb-4">
        <ActionError message={actionError} />
      </div>

      {/* Orders Table */}
      <LoadState loading={loading} error={error} onRetry={reload}>
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[14px]">
              <thead>
                <tr className="border-b border-line bg-tile/40 text-[12px] uppercase font-bold text-ink-3 tracking-wider">
                  <th className="py-3 px-4">Order ID</th>
                  <th className="py-3 px-4">Assigned Seller Store</th>
                  <th className="py-3 px-4">Items / SKU</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Seller Progress</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-ink-3">
                      {orders.length === 0 ? "No orders have been placed yet." : "No orders found matching your criteria."}
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((o) => {
                    const isOfficial = platformStore?.id === o.vendorId;
                    const isPendingRoute = o.status === "CONFIRMED" || o.status === "PENDING_PAYMENT";
                    const isProcessing = o.status === "PROCESSING";
                    const isReadyPacked = o.status === "READY_PACKED";
                    const isShipped = o.status === "SHIPPED";
                    const isDelivered = o.status === "DELIVERED" || o.status === "COMPLETED";

                    return (
                      <tr key={o.id} className="hover:bg-paper/50 transition-colors">
                        {/* Order Number */}
                        <td className="py-3.5 px-4 font-mono font-bold text-[#0D2459]">
                          {o.subOrderNumber}
                          <span className="block text-[11px] font-normal text-[#64748B]">Ord #{o.orderId}</span>
                        </td>

                        {/* Store Name */}
                        <td className="py-3.5 px-4 font-medium text-[#0D2459]">
                          <span className="font-bold">{storeName(o.vendorId)}</span>
                          {isOfficial && (
                            <span className="ml-1.5 inline-block text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                              Official
                            </span>
                          )}
                        </td>

                        {/* Items */}
                        <td className="py-3.5 px-4">
                          <p className="font-semibold text-[#0D2459] line-clamp-1">{o.items[0]?.name || "Product"}</p>
                          {o.items.length > 1 && (
                            <span className="text-[11px] text-[#64748B] font-semibold">+ {o.items.length - 1} more items</span>
                          )}
                        </td>

                        {/* Amount */}
                        <td className="py-3.5 px-4 num font-bold text-[#0D2459] whitespace-nowrap">
                          {lkr(o.total)}
                          <span className="block text-[11px] font-normal text-emerald-700">
                            Fee: {isOfficial ? "0%" : lkr(o.commission)}
                          </span>
                        </td>

                        {/* Seller Progress / Real-time tracking */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {isPendingRoute && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                              <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                              Needs Admin Route
                            </span>
                          )}
                          {isProcessing && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-800 border border-blue-200">
                              <Package className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                              Seller Preparing & Packing
                            </span>
                          )}
                          {isReadyPacked && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
                              <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                              Packed · Awaiting Courier
                            </span>
                          )}
                          {isShipped && (
                            <div>
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-sky-50 text-sky-800 border border-sky-200">
                                <Truck className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                                In Transit · {o.carrier || "Courier"}
                              </span>
                              {o.trackingNumber && (
                                <p className="text-[11px] text-[#64748B] font-mono mt-0.5">
                                  AWB: {o.trackingNumber}
                                </p>
                              )}
                            </div>
                          )}
                          {isDelivered && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              Delivered to Buyer
                            </span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Route Button for Admin */}
                            {isPendingRoute && (
                              <button
                                onClick={() => setRoutingOrder(o)}
                                className="btn btn-sm btn-primary text-xs font-bold flex items-center gap-1"
                              >
                                <Send className="w-3.5 h-3.5" />
                                Route to Store
                              </button>
                            )}

                            {/* Mark Delivered button if shipped */}
                            {isShipped && (
                              <button
                                onClick={() => markDelivered(o)}
                                disabled={busy === o.id}
                                className="btn btn-sm btn-secondary text-xs font-semibold"
                              >
                                {busy === o.id ? "Saving…" : "Mark Delivered"}
                              </button>
                            )}

                            {/* Dispatch override if packed */}
                            {isReadyPacked && (
                              <button
                                onClick={() => setDispatching(o)}
                                className="btn btn-sm btn-secondary text-xs font-semibold"
                              >
                                Dispatch
                              </button>
                            )}

                            {/* Details inspection */}
                            <button
                              onClick={() => setSelectedOrder(o)}
                              title="Inspect Live Order Lifecycle"
                              className="btn btn-sm btn-ghost p-1.5"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setShowInvoice(o)}
                              title="Print Tax Invoice"
                              className="btn btn-sm btn-secondary p-1.5"
                            >
                              <FileText className="w-4 h-4 text-brand" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </LoadState>

      {/* Route Order Dialog */}
      <RouteOrderModal
        order={routingOrder}
        stores={stores}
        onClose={() => setRoutingOrder(null)}
        onRouted={reload}
      />

      {/* Dispatch Dialog (Backup) */}
      <DispatchDialog order={dispatching} onClose={() => setDispatching(null)} onDispatched={reload} />

      {/* Order Details & Full Lifecycle Tracker Modal */}
      {selectedOrder && (
        <Dialog
          open
          onClose={() => setSelectedOrder(null)}
          title={`Consignment ${selectedOrder.subOrderNumber} · Order Details`}
          description={`Master Order #${selectedOrder.orderId} · Assigned Store: ${storeName(selectedOrder.vendorId)}`}
          width="lg"
          footer={
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setShowInvoice(selectedOrder);
                    setSelectedOrder(null);
                  }}
                  className="btn btn-secondary flex items-center gap-1.5 text-xs font-semibold"
                >
                  <FileText className="w-3.5 h-3.5" /> Tax Invoice
                </button>
                <button
                  onClick={() => {
                    setShowLabel(selectedOrder);
                    setSelectedOrder(null);
                  }}
                  className="btn btn-secondary flex items-center gap-1.5 text-xs font-semibold"
                >
                  <Truck className="w-3.5 h-3.5" /> Shipping Label
                </button>
              </div>
              <button onClick={() => setSelectedOrder(null)} className="btn btn-secondary">
                Close
              </button>
            </div>
          }
        >
          <div className="space-y-4">
            {/* Live Progress Stepper */}
            <OrderLifecycleStepper
              status={selectedOrder.status}
              carrier={selectedOrder.carrier}
              trackingNumber={selectedOrder.trackingNumber}
            />

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-tile/50 p-3.5 rounded-xl border border-line">
              <div>
                <span className="text-[11px] font-bold text-ink-3 uppercase block">Package Status</span>
                <span className="font-bold text-ink mt-0.5 inline-block">
                  {ORDER_STATUS_INFO[selectedOrder.status]?.label || selectedOrder.status}
                </span>
              </div>
              <div>
                <span className="text-[11px] font-bold text-ink-3 uppercase block">Assigned Seller Store</span>
                <span className="font-bold text-ink mt-0.5 inline-block">{storeName(selectedOrder.vendorId)}</span>
              </div>
              <div>
                <span className="text-[11px] font-bold text-ink-3 uppercase block">Total Amount</span>
                <span className="font-extrabold text-ink num mt-0.5 inline-block">{lkr(selectedOrder.total)}</span>
              </div>
              <div>
                <span className="text-[11px] font-bold text-ink-3 uppercase block">Platform Commission</span>
                <span className="font-bold text-emerald-700 num mt-0.5 inline-block">{lkr(selectedOrder.commission)}</span>
              </div>
            </div>

            <div>
              <h4 className="text-[13px] font-bold uppercase tracking-wider text-ink-3 mb-2">Package Items</h4>
              <div className="border border-line rounded-lg divide-y divide-line overflow-hidden">
                {selectedOrder.items.map((l) => (
                  <div key={l.id} className="p-3 flex items-center justify-between gap-3 bg-white">
                    <div>
                      <p className="font-bold text-ink text-[14px]">{l.name}</p>
                      <p className="text-[12px] font-mono text-ink-3">SKU: {l.sku || "—"} · Qty: {l.quantity}</p>
                    </div>
                    <span className="num font-bold text-ink text-[15px]">{lkr(l.lineTotal)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="border border-line rounded-lg p-3.5 bg-paper/30 space-y-1.5 text-[13px]">
              <div className="flex justify-between text-ink-2">
                <span>Items Subtotal:</span>
                <span className="num font-semibold">{lkr(selectedOrder.total)}</span>
              </div>
              <div className="flex justify-between text-ink font-bold pt-2 border-t border-line text-[14px]">
                <span>Grand Total:</span>
                <span className="num text-brand">{lkr(selectedOrder.total)}</span>
              </div>
            </div>
          </div>
        </Dialog>
      )}

      {/* Tax Invoice Modal */}
      {showInvoice && (
        <Dialog
          open
          onClose={() => setShowInvoice(null)}
          title={`Tax Invoice · ${showInvoice.subOrderNumber}`}
          description="GST Tax Invoice ready for printing and dispatch documentation"
          width="lg"
          footer={
            <div className="flex items-center justify-between w-full">
              <button onClick={() => window.print()} className="btn btn-primary flex items-center gap-2">
                <Printer className="w-4 h-4" /> Print Tax Invoice
              </button>
              <button onClick={() => setShowInvoice(null)} className="btn btn-secondary">
                Done
              </button>
            </div>
          }
        >
          <div className="border border-line p-6 rounded-xl bg-white space-y-6 text-[13px]">
            <div className="flex justify-between items-start border-b border-line pb-4">
              <div>
                <h2 className="text-xl font-black text-ink">HASHNATE MARKETPLACE</h2>
                <p className="text-ink-3 text-[12px]">GSTIN: 33AAACH1234F1Z8</p>
                <p className="text-ink-3 text-[12px]">Seller: {storeName(showInvoice.vendorId)}</p>
              </div>
              <div className="text-right">
                <span className="text-[11px] font-bold uppercase bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded">ORIGINAL FOR RECIPIENT</span>
                <p className="font-mono font-bold text-ink mt-2">INV-2026-{showInvoice.id}</p>
              </div>
            </div>

            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-line text-[11px] font-bold text-ink-3 uppercase">
                  <th className="py-2">Item Description</th>
                  <th className="py-2">SKU</th>
                  <th className="py-2 text-right">Price</th>
                  <th className="py-2 text-center">Qty</th>
                  <th className="py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {showInvoice.items.map((l) => (
                  <tr key={l.id}>
                    <td className="py-2.5 font-semibold text-ink">{l.name}</td>
                    <td className="py-2.5 font-mono text-ink-3">{l.sku || "—"}</td>
                    <td className="py-2.5 text-right num">{lkr(l.unitPrice)}</td>
                    <td className="py-2.5 text-center num">{l.quantity}</td>
                    <td className="py-2.5 text-right num font-bold">{lkr(l.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="border-t border-line pt-3 flex justify-between font-bold text-[14px]">
              <span>Invoice Total (Incl. GST):</span>
              <span className="num text-brand">{lkr(showInvoice.total)}</span>
            </div>
          </div>
        </Dialog>
      )}

      {/* Shipping Label Modal */}
      {showLabel && (
        <Dialog
          open
          onClose={() => setShowLabel(null)}
          title={`Shipping Manifest Label · ${showLabel.subOrderNumber}`}
          description="Carrier package label for package attachment"
          footer={
            <div className="flex items-center justify-between w-full">
              <button onClick={() => window.print()} className="btn btn-primary flex items-center gap-2">
                <Printer className="w-4 h-4" /> Print Barcode Label
              </button>
              <button onClick={() => setShowLabel(null)} className="btn btn-secondary">
                Done
              </button>
            </div>
          }
        >
          <div className="border-2 border-dashed border-ink/40 p-5 rounded-xl bg-white space-y-4 text-[12px] font-mono">
            <div className="flex justify-between items-center border-b pb-2">
              <span className="font-bold text-sm">HASHNATE EXPRESS</span>
              <span className="font-bold text-sm">PRIORITY SURFACE</span>
            </div>
            <div className="py-4 text-center bg-paper rounded border border-line">
              <div className="h-8 max-w-[200px] mx-auto bg-ink/80 flex items-center justify-center text-white text-[10px] tracking-widest">
                ||||| | |||| || ||||| |||
              </div>
              <p className="mt-1 font-bold text-[11px]">{showLabel.trackingNumber || `AWB-${showLabel.id}8820`}</p>
            </div>
            <div className="grid grid-cols-2 gap-4 border-t pt-2 text-[11px]">
              <div>
                <p className="font-bold text-ink-3">SHIP FROM:</p>
                <p className="font-semibold text-ink">{storeName(showLabel.vendorId)}</p>
                <p className="text-ink-3">Marketplace Merchant Partner</p>
              </div>
              <div>
                <p className="font-bold text-ink-3">SHIP TO (BUYER):</p>
                <p className="font-semibold text-ink">Order Recipient #{showLabel.orderId}</p>
                <p className="text-ink-3">Direct Delivery Destination</p>
              </div>
            </div>
          </div>
        </Dialog>
      )}
    </>
  );
}
