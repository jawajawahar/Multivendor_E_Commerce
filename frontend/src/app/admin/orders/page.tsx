"use client";

import { useMemo, useState } from "react";
import { 
  Download, 
  Eye, 
  FileText, 
  Package, 
  Printer, 
  Search, 
  Truck, 
  X
} from "lucide-react";
import { useAdmin } from "@/lib/console-state";
import { lkr, formatDate } from "@/lib/format";
import { SELLER_STAGE, stageOf } from "@/lib/labels";
import { OrderStatus, SubOrder } from "@/lib/types";
import { PageHeader, Tabs } from "@/components/console/ConsoleShell";
import { Dialog } from "@/components/ui/Dialog";
import { StatusMark } from "@/components/ui/StatusMark";

type OrderFilter = "ALL" | "TO_SHIP" | "SHIPPED" | "DELIVERED" | "CANCELLED";

const MOCK_ADMIN_ORDERS: SubOrder[] = [
  {
    id: 1042,
    subOrderNumber: "PKG-1042",
    orderId: 501,
    vendorId: 1,
    vendorName: "ProLens Studio",
    status: "DELIVERED",
    total: 18641,
    commission: 932,
    vendorEarnings: 17709,
    carrier: "Blue Dart",
    trackingNumber: "BD-88291039",
    items: [
      { id: 1, productId: 1, name: "4K Vlogging Camera with Flip Screen", sku: "CAM-4K-VLOG", unitPrice: 18641, quantity: 1, lineTotal: 18641 }
    ]
  },
  {
    id: 1041,
    subOrderNumber: "PKG-1041",
    orderId: 500,
    vendorId: 1,
    vendorName: "ProLens Studio",
    status: "SHIPPED",
    total: 12099,
    commission: 600,
    vendorEarnings: 11499,
    carrier: "Delhivery",
    trackingNumber: "DEL-99281039",
    items: [
      { id: 2, productId: 18, name: "Samsung S26 Ultra", sku: "09876543190", unitPrice: 12000, quantity: 1, lineTotal: 12000 }
    ]
  },
  {
    id: 1040,
    subOrderNumber: "PKG-1040",
    orderId: 499,
    vendorId: 2,
    vendorName: "AudioCraft Official",
    status: "PROCESSING",
    total: 4299,
    commission: 215,
    vendorEarnings: 4084,
    items: [
      { id: 3, productId: 9, name: "Wireless Noise Cancelling Earbuds Pro", sku: "AUDIO-PRO-9", unitPrice: 4299, quantity: 1, lineTotal: 4299 }
    ]
  },
  {
    id: 1039,
    subOrderNumber: "PKG-1039",
    orderId: 498,
    vendorId: 3,
    vendorName: "VoltCore Direct",
    status: "CONFIRMED",
    total: 2998,
    commission: 145,
    vendorEarnings: 2754,
    items: [
      { id: 4, productId: 12, name: "Magnetic MagSafe Fast PowerBank 10000mAh", sku: "PWR-MAG-10", unitPrice: 2899, quantity: 1, lineTotal: 2899 }
    ]
  },
  {
    id: 1038,
    subOrderNumber: "PKG-1038",
    orderId: 497,
    vendorId: 1,
    vendorName: "ProLens Studio",
    status: "CANCELLED",
    total: 1499,
    commission: 75,
    vendorEarnings: 1424,
    items: [
      { id: 5, productId: 15, name: "Braided USB-C Fast Charging Cable 2M", sku: "CBL-TC-2M", unitPrice: 1499, quantity: 1, lineTotal: 1499 }
    ]
  }
];

export default function AdminOrdersPage() {
  const { subOrders: liveOrders, storeName } = useAdmin();
  const [filter, setFilter] = useState<OrderFilter>("ALL");
  const [search, setSearch] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<SubOrder | null>(null);
  const [showInvoice, setShowInvoice] = useState<SubOrder | null>(null);
  const [showLabel, setShowLabel] = useState<SubOrder | null>(null);

  // Combine live sub-orders with fallback mocks if database empty
  const orders = useMemo(() => {
    return liveOrders && liveOrders.length > 0 ? liveOrders : MOCK_ADMIN_ORDERS;
  }, [liveOrders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const stage = stageOf(o.status);
      const matchFilter =
        filter === "ALL" ||
        (filter === "TO_SHIP" && stage === "TO_SHIP") ||
        (filter === "SHIPPED" && stage === "SHIPPED") ||
        (filter === "DELIVERED" && stage === "DELIVERED") ||
        (filter === "CANCELLED" && stage === "CANCELLED");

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
    toShip: orders.filter((o) => stageOf(o.status) === "TO_SHIP").length,
    shipped: orders.filter((o) => stageOf(o.status) === "SHIPPED").length,
    delivered: orders.filter((o) => stageOf(o.status) === "DELIVERED").length,
    cancelled: orders.filter((o) => stageOf(o.status) === "CANCELLED").length,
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
        title="Order Management"
        description="Monitor, dispatch, and moderate all vendor consignments, customer invoices, and shipment tracking across the platform."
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
          { id: "TO_SHIP", label: "To Ship / Processing", count: counts.toShip },
          { id: "SHIPPED", label: "Shipped & In Transit", count: counts.shipped },
          { id: "DELIVERED", label: "Delivered", count: counts.delivered },
          { id: "CANCELLED", label: "Cancelled / Returned", count: counts.cancelled },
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

      {/* Orders Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[14px]">
            <thead>
              <tr className="border-b border-line bg-tile/40 text-[12px] uppercase font-bold text-ink-3 tracking-wider">
                <th className="py-3 px-4">Order ID</th>
                <th className="py-3 px-4">Seller Store</th>
                <th className="py-3 px-4">Items / SKU</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Commission</th>
                <th className="py-3 px-4">Status Stage</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-ink-3">
                    No orders found matching your criteria.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((o) => {
                  const stage = stageOf(o.status);
                  const stageInfo = SELLER_STAGE[stage];
                  return (
                    <tr key={o.id} className="hover:bg-paper/50 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-ink">
                        {o.subOrderNumber}
                        <span className="block text-[11px] font-normal text-ink-3">Ord #{o.orderId}</span>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-ink">
                        {storeName(o.vendorId)}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-ink line-clamp-1">{o.items[0]?.name || "Product"}</p>
                        {o.items.length > 1 && (
                          <span className="text-[11px] text-ink-3 font-semibold">+ {o.items.length - 1} more items</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 num font-bold text-ink whitespace-nowrap">
                        {lkr(o.total)}
                      </td>
                      <td className="py-3.5 px-4 num font-semibold text-emerald-700 whitespace-nowrap">
                        {lkr(o.commission)} (5%)
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusMark tone={stageInfo.tone}>
                          {stageInfo.label}
                        </StatusMark>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedOrder(o)}
                            title="View Order Details"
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
                          <button
                            onClick={() => setShowLabel(o)}
                            title="Print Shipping Label"
                            className="btn btn-sm btn-secondary p-1.5"
                          >
                            <Truck className="w-4 h-4 text-ink-2" />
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

      {/* Order Details Modal */}
      {selectedOrder && (
        <Dialog
          open
          onClose={() => setSelectedOrder(null)}
          title={`Consignment ${selectedOrder.subOrderNumber} · Order Details`}
          description={`Master Order #${selectedOrder.orderId} · Store: ${storeName(selectedOrder.vendorId)}`}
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
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-tile/50 p-3.5 rounded-xl border border-line">
              <div>
                <span className="text-[11px] font-bold text-ink-3 uppercase block">Package Status</span>
                <span className="font-bold text-ink mt-0.5 inline-block">
                  <StatusMark tone={SELLER_STAGE[stageOf(selectedOrder.status)].tone}>
                    {SELLER_STAGE[stageOf(selectedOrder.status)].label}
                  </StatusMark>
                </span>
              </div>
              <div>
                <span className="text-[11px] font-bold text-ink-3 uppercase block">Seller Store</span>
                <span className="font-bold text-ink mt-0.5 inline-block">{storeName(selectedOrder.vendorId)}</span>
              </div>
              <div>
                <span className="text-[11px] font-bold text-ink-3 uppercase block">Total Amount</span>
                <span className="font-extrabold text-ink num mt-0.5 inline-block">{lkr(selectedOrder.total)}</span>
              </div>
              <div>
                <span className="text-[11px] font-bold text-ink-3 uppercase block">Platform Fee (5%)</span>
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
          description="Carrier routing label with barcode manifest for partner couriers"
          width="md"
          footer={
            <div className="flex items-center justify-between w-full">
              <button onClick={() => window.print()} className="btn btn-primary flex items-center gap-2">
                <Printer className="w-4 h-4" /> Print Label
              </button>
              <button onClick={() => setShowLabel(null)} className="btn btn-secondary">
                Done
              </button>
            </div>
          }
        >
          <div className="border-2 border-dashed border-ink p-5 rounded-lg bg-white space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <div>
                <span className="font-black text-lg">BLUE DART EXPRESS</span>
                <p className="text-[11px] font-mono">SERVICE: AIR PRIORITY</p>
              </div>
              <span className="border border-ink px-2 py-0.5 font-mono text-xs font-bold">PREPAID</span>
            </div>

            <div className="py-2 text-center">
              <div className="font-mono text-3xl tracking-widest font-black py-2 bg-tile/40 rounded">
                ||| | |||| || |||||| | |||
              </div>
              <p className="font-mono text-xs text-ink-3 mt-1">TRACKING: BLUEDART-88291039{showLabel.id}</p>
            </div>

            <div className="border-t pt-3 text-xs space-y-1">
              <p className="font-bold text-ink">SHIP TO:</p>
              <p className="text-ink-2">Hashnate Customer / Verified Buyer</p>
              <p className="text-ink-2">Plot 42, Anna Nagar West Extension, Chennai - 600040</p>
              <p className="text-ink-2">Contact: +91 98401 23456</p>
            </div>

            <div className="border-t pt-2 text-[11px] text-ink-3 flex justify-between">
              <span>Return: {storeName(showLabel.vendorId)}</span>
              <span>Weight: 0.85 kg</span>
            </div>
          </div>
        </Dialog>
      )}
    </>
  );
}
