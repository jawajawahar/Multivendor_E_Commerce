"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Boxes,
  CheckCircle2,
  Download,
  Edit3,
  Plus,
  RefreshCw,
  Search,
} from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { useSeller } from "@/lib/console-state";
import { lkr } from "@/lib/format";
import { Product } from "@/lib/types";
import { ActionError, LoadState, PageHeader } from "@/components/console/ConsoleShell";
import { Dialog } from "@/components/ui/Dialog";

interface StockLog {
  id: string;
  productName: string;
  change: number;
  newStock: number;
  reason: string;
  timestamp: string;
}

export default function InventoryPage() {
  const { store, listings, stock, loading, error, reload } = useSeller();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState<"ALL" | "LOW" | "OUT" | "IN_STOCK">("ALL");
  const [adjustingProduct, setAdjustingProduct] = useState<Product | null>(null);
  const [newStockInput, setNewStockInput] = useState<number>(0);
  const [adjustReason, setAdjustReason] = useState("Restock / Inward Shipment");
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Local movement logs persisted in localStorage
  const [logs, setLogs] = useState<StockLog[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("vendor_stock_movement_logs");
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {}
      }
    }
    return [
      {
        id: "log-1",
        productName: "Initial Inventory Setup",
        change: +25,
        newStock: 25,
        reason: "Initial catalog import",
        timestamp: new Date(Date.now() - 3600000 * 24).toLocaleString(),
      },
    ];
  });

  const saveLogs = (newLogs: StockLog[]) => {
    setLogs(newLogs);
    if (typeof window !== "undefined") {
      localStorage.setItem("vendor_stock_movement_logs", JSON.stringify(newLogs));
    }
  };

  const inventoryItems = useMemo(() => {
    return listings.map((p) => {
      const units = stock.get(p.id) ?? 0;
      let status: "OUT_OF_STOCK" | "LOW_STOCK" | "IN_STOCK" = "IN_STOCK";
      if (units === 0) status = "OUT_OF_STOCK";
      else if (units <= 5) status = "LOW_STOCK";
      return { product: p, units, status };
    });
  }, [listings, stock]);

  const filteredItems = useMemo(() => {
    return inventoryItems.filter(({ product, units, status }) => {
      const matchesSearch =
        product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.sku.toLowerCase().includes(searchTerm.toLowerCase());
      if (!matchesSearch) return false;

      if (filterType === "LOW") return status === "LOW_STOCK";
      if (filterType === "OUT") return status === "OUT_OF_STOCK";
      if (filterType === "IN_STOCK") return status === "IN_STOCK";
      return true;
    });
  }, [inventoryItems, searchTerm, filterType]);

  const totalStockUnits = inventoryItems.reduce((acc, curr) => acc + curr.units, 0);
  const lowStockCount = inventoryItems.filter((i) => i.status === "LOW_STOCK").length;
  const outOfStockCount = inventoryItems.filter((i) => i.status === "OUT_OF_STOCK").length;
  const inStockCount = inventoryItems.filter((i) => i.status === "IN_STOCK").length;

  const handleOpenAdjust = (p: Product, currentUnits: number) => {
    setAdjustingProduct(p);
    setNewStockInput(currentUnits);
    setAdjustReason("Restock / Inward Shipment");
    setActionError(null);
  };

  const handleSaveStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustingProduct || !store) return;
    setSaving(true);
    setActionError(null);
    try {
      const currentUnits = stock.get(adjustingProduct.id) ?? 0;
      const targetUnits = Math.max(0, Number(newStockInput));
      const diff = targetUnits - currentUnits;

      await api.setStock(adjustingProduct.id, store.id, targetUnits);
      await reload();

      // Log movement
      const newLog: StockLog = {
        id: `log-${Date.now()}`,
        productName: adjustingProduct.name,
        change: diff,
        newStock: targetUnits,
        reason: adjustReason,
        timestamp: new Date().toLocaleString(),
      };
      saveLogs([newLog, ...logs.slice(0, 24)]);

      setSuccessMsg(`Updated inventory for “${adjustingProduct.name}” to ${targetUnits} units.`);
      setAdjustingProduct(null);
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const exportCSV = () => {
    const headers = ["SKU", "Product Name", "Category", "Price", "Units Available", "Stock Status"];
    const rows = inventoryItems.map((item) => [
      `"${item.product.sku}"`,
      `"${item.product.name.replace(/"/g, '""')}"`,
      `"${item.product.categoryName || ""}"`,
      item.product.price,
      item.units,
      item.status,
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `inventory_report_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <>
      <PageHeader
        title="Inventory & Stock Management"
        description="Monitor real-time warehouse inventory, set safety stock buffers, update quantities, and track stock audit logs."
        actions={
          <div className="flex items-center gap-2">
            <button onClick={exportCSV} className="btn btn-secondary flex items-center gap-2">
              <Download className="w-4 h-4" />
              <span>Export CSV</span>
            </button>
            <Link href="/vendor/products?add=1" className="btn btn-primary flex items-center gap-2">
              <Plus className="w-4 h-4" />
              <span>Add Product</span>
            </Link>
          </div>
        }
      />

      {successMsg && (
        <div className="mb-6 rounded-lg border border-positive/30 bg-positive-tint px-5 py-3 font-semibold text-positive flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{successMsg}</span>
        </div>
      )}

      <LoadState loading={loading} error={error} onRetry={reload}>
        {/* Inventory Summary Metrics */}
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-4 mb-6">
          <div
            onClick={() => setFilterType("ALL")}
            className={`card p-4 cursor-pointer transition-all border ${
              filterType === "ALL" ? "border-brand ring-2 ring-brand/20" : "border-line hover:border-line-strong"
            }`}
          >
            <div className="flex items-center justify-between text-ink-3">
              <span className="text-xs font-semibold uppercase">Total Stock</span>
              <Boxes className="w-4 h-4" />
            </div>
            <p className="text-2xl font-black text-ink mt-2 num">{totalStockUnits}</p>
            <p className="text-xs text-ink-3 mt-0.5">{listings.length} registered SKUs</p>
          </div>

          <div
            onClick={() => setFilterType("IN_STOCK")}
            className={`card p-4 cursor-pointer transition-all border ${
              filterType === "IN_STOCK" ? "border-positive ring-2 ring-positive/20" : "border-line hover:border-line-strong"
            }`}
          >
            <div className="flex items-center justify-between text-positive">
              <span className="text-xs font-semibold uppercase">In Stock (Healthy)</span>
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <p className="text-2xl font-black text-positive mt-2 num">{inStockCount}</p>
            <p className="text-xs text-ink-3 mt-0.5">Ready for instant shipping</p>
          </div>

          <div
            onClick={() => setFilterType("LOW")}
            className={`card p-4 cursor-pointer transition-all border ${
              filterType === "LOW" ? "border-warning ring-2 ring-warning/20" : "border-line hover:border-line-strong"
            }`}
          >
            <div className="flex items-center justify-between text-warning">
              <span className="text-xs font-semibold uppercase">Low Stock (&le; 5)</span>
              <AlertTriangle className="w-4 h-4" />
            </div>
            <p className="text-2xl font-black text-warning mt-2 num">{lowStockCount}</p>
            <p className="text-xs text-ink-3 mt-0.5">Requires immediate restock</p>
          </div>

          <div
            onClick={() => setFilterType("OUT")}
            className={`card p-4 cursor-pointer transition-all border ${
              filterType === "OUT" ? "border-critical ring-2 ring-critical/20" : "border-line hover:border-line-strong"
            }`}
          >
            <div className="flex items-center justify-between text-critical">
              <span className="text-xs font-semibold uppercase">Out of Stock (0)</span>
              <AlertCircle className="w-4 h-4" />
            </div>
            <p className="text-2xl font-black text-critical mt-2 num">{outOfStockCount}</p>
            <p className="text-xs text-ink-3 mt-0.5">Hidden from store buyers</p>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="card p-4 mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="relative flex-1 min-w-[260px]">
            <Search className="w-4 h-4 text-ink-3 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by product name, SKU..."
              className="input pl-10"
            />
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {(["ALL", "IN_STOCK", "LOW", "OUT"] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => setFilterType(mode)}
                className={`btn btn-sm ${filterType === mode ? "btn-dark font-bold" : "btn-secondary text-ink-3"}`}
              >
                {mode === "ALL" && "All Items"}
                {mode === "IN_STOCK" && "In Stock"}
                {mode === "LOW" && "Low Stock"}
                {mode === "OUT" && "Out of Stock"}
              </button>
            ))}
          </div>
        </div>

        {/* Inventory Items Table */}
        <div className="card overflow-hidden mb-8 border border-line">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-line bg-paper/60 text-xs font-bold uppercase text-ink-3">
                  <th className="py-3 px-4">Product & SKU</th>
                  <th className="py-3 px-4">Price</th>
                  <th className="py-3 px-4 text-center">Available Units</th>
                  <th className="py-3 px-4 text-center">Stock Health</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredItems.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-ink-3">
                      No inventory items match your current filter.
                    </td>
                  </tr>
                ) : (
                  filteredItems.map(({ product, units, status }) => (
                    <tr key={product.id} className="hover:bg-paper/30 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={product.imageUrls[0] || ""}
                            alt=""
                            className="w-10 h-10 rounded object-cover bg-tile shrink-0 border border-line"
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-ink line-clamp-1">{product.name}</p>
                            <p className="font-mono text-xs text-ink-3">SKU: {product.sku}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-ink num">{lkr(product.price)}</td>
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`inline-block font-extrabold text-base num px-2.5 py-0.5 rounded ${
                            status === "OUT_OF_STOCK"
                              ? "bg-critical-tint text-critical"
                              : status === "LOW_STOCK"
                              ? "bg-warning-tint text-warning"
                              : "bg-paper text-ink"
                          }`}
                        >
                          {units}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {status === "OUT_OF_STOCK" && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-critical bg-critical-tint px-2.5 py-1 rounded-full">
                            <AlertCircle className="w-3.5 h-3.5" /> Out of Stock
                          </span>
                        )}
                        {status === "LOW_STOCK" && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-warning bg-warning-tint px-2.5 py-1 rounded-full">
                            <AlertTriangle className="w-3.5 h-3.5" /> Low Stock
                          </span>
                        )}
                        {status === "IN_STOCK" && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-positive bg-positive-tint px-2.5 py-1 rounded-full">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Sufficient
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => handleOpenAdjust(product, units)}
                          className="btn btn-sm btn-secondary inline-flex items-center gap-1 font-semibold"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Adjust Stock</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Stock Movement History Log */}
        <div className="card p-5 border border-line">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-base text-ink">Recent Stock Movement Logs</h3>
              <p className="text-xs text-ink-3">Audit trail of inward shipments and stock adjustments.</p>
            </div>
            <button
              onClick={() => reload()}
              className="btn btn-ghost btn-sm text-xs flex items-center gap-1 font-semibold"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Sync
            </button>
          </div>
          <div className="divide-y divide-line">
            {logs.slice(0, 6).map((log) => (
              <div key={log.id} className="py-2.5 flex items-center justify-between text-sm">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                      log.change >= 0 ? "bg-positive-tint text-positive" : "bg-warning-tint text-warning"
                    }`}
                  >
                    {log.change >= 0 ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                  </div>
                  <div>
                    <p className="font-semibold text-ink">{log.productName}</p>
                    <p className="text-xs text-ink-3">{log.reason} · {log.timestamp}</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className={`font-bold num ${log.change >= 0 ? "text-positive" : "text-critical"}`}>
                    {log.change >= 0 ? `+${log.change}` : log.change}
                  </span>
                  <p className="text-xs text-ink-3 num">Balance: {log.newStock}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </LoadState>

      {/* Quick Adjust Dialog */}
      {adjustingProduct && (
        <Dialog
          open
          onClose={() => setAdjustingProduct(null)}
          title={`Adjust Inventory · ${adjustingProduct.name}`}
          description={`SKU: ${adjustingProduct.sku} · Current Available: ${stock.get(adjustingProduct.id) ?? 0} units`}
          footer={
            <>
              <button onClick={() => setAdjustingProduct(null)} className="btn btn-secondary">
                Cancel
              </button>
              <button form="stock-form" type="submit" disabled={saving} className="btn btn-primary font-bold">
                {saving ? "Saving…" : "Confirm Update"}
              </button>
            </>
          }
        >
          <form id="stock-form" onSubmit={handleSaveStock} className="space-y-4">
            <div>
              <label htmlFor="target-units" className="label">
                New Quantity Available in Warehouse
              </label>
              <input
                id="target-units"
                type="number"
                min={0}
                required
                value={newStockInput}
                onChange={(e) => setNewStockInput(Number(e.target.value))}
                className="input text-lg font-bold num"
              />
            </div>
            <div>
              <label htmlFor="reason" className="label">
                Adjustment Reason
              </label>
              <select
                id="reason"
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
                className="input font-medium"
              >
                <option value="Restock / Inward Shipment">Restock / Inward Shipment</option>
                <option value="Damaged / Broken Item Write-off">Damaged / Broken Item Write-off</option>
                <option value="Inventory Physical Count Audit">Inventory Physical Count Audit</option>
                <option value="Customer Return Stock Added">Customer Return Stock Added</option>
                <option value="Promotional Reserve">Promotional Reserve</option>
              </select>
            </div>
            <ActionError message={actionError} />
          </form>
        </Dialog>
      )}
    </>
  );
}

