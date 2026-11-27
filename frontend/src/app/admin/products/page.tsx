"use client";

import { useEffect, useState } from "react";
import { Check, Edit2, Percent, Plus, ShieldCheck } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { useAdmin } from "@/lib/console-state";
import { lkr } from "@/lib/format";
import { Category, Product } from "@/lib/types";
import { ActionError, LoadState, PageHeader, Tabs } from "@/components/console/ConsoleShell";
import { Dialog } from "@/components/ui/Dialog";
import { MultiImageInput } from "@/components/ui/MultiImageInput";
import { PricingInputGroup } from "@/components/console/PricingInputGroup";

const BLANK = {
  vendorId: "",
  categoryId: "1",
  name: "",
  sku: "",
  price: "",
  compareAtPrice: "",
  commissionRate: "10",
  stock: "",
  imageUrls: [] as string[],
  description: "",
};

const FALLBACK_CATEGORIES: Category[] = [
  { id: 1, name: "Smartphones", slug: "smartphones", active: true },
  { id: 4, name: "Cameras & Optics", slug: "cameras-&-optics", active: true },
  { id: 5, name: "Electronic Accessories", slug: "electronic-accessories", active: true },
  { id: 6, name: "Smartphones & Tablets", slug: "smartphones-&-tablets", active: true },
  { id: 7, name: "Audio & Headphones", slug: "audio-&-headphones", active: true },
  { id: 8, name: "Gaming & Consoles", slug: "gaming-&-consoles", active: true },
  { id: 9, name: "Watches & Wearables", slug: "watches-&-wearables", active: true },
];

function AdminAddProductDialog({
  open,
  onClose,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: (p: Product) => void;
}) {
  const { stores, reload } = useAdmin();
  const [categories, setCategories] = useState<Category[]>(FALLBACK_CATEGORIES);
  const [f, setF] = useState(BLANK);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      api.categories().then((cats) => {
        if (cats && cats.length > 0) {
          setCategories(cats);
          setF((prev) => ({
            ...prev,
            vendorId: prev.vendorId || String(stores[0]?.id ?? ""),
            categoryId: prev.categoryId || String(cats[0].id),
          }));
        } else {
          setCategories(FALLBACK_CATEGORIES);
          setF((prev) => ({
            ...prev,
            vendorId: prev.vendorId || String(stores[0]?.id ?? ""),
            categoryId: prev.categoryId || String(FALLBACK_CATEGORIES[0].id),
          }));
        }
      }).catch(() => {
        setCategories(FALLBACK_CATEGORIES);
        setF((prev) => ({
          ...prev,
          vendorId: prev.vendorId || String(stores[0]?.id ?? ""),
          categoryId: prev.categoryId || String(FALLBACK_CATEGORIES[0].id),
        }));
      });
      setError(null);
    }
  }, [open, stores]);

  const set = (k: keyof typeof BLANK) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setF((prev) => ({ ...prev, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.vendorId || !f.categoryId) return;
    setSaving(true);
    setError(null);
    try {
      const validImages = f.imageUrls.map((u) => u.trim()).filter((u) => u.length > 0);
      const vId = Number(f.vendorId);
      const created = await api.createProduct({
        vendorId: vId,
        categoryId: Number(f.categoryId),
        name: f.name.trim(),
        sku: f.sku.trim(),
        description: f.description.trim(),
        price: Number(f.price),
        compareAtPrice: f.compareAtPrice ? Number(f.compareAtPrice) : undefined,
        imageUrls: validImages,
      });

      // Admin added products are auto-approved directly into the catalog
      const commRate = f.commissionRate ? Number(f.commissionRate) : 10;
      await api.setProductStatus(created.id, "APPROVED", commRate).catch(() => {});
      if (f.stock) {
        await api.setStock(created.id, vId, Number(f.stock)).catch(() => {});
      }

      await reload();
      setF(BLANK);
      onSaved(created);
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      width="lg"
      title="Add a product (Admin)"
      description="Create a product directly for any vendor store. Admin-added products are automatically approved and live in the shop."
      footer={
        <>
          <button type="button" onClick={onClose} className="btn btn-secondary">
            Cancel
          </button>
          <button form="admin-add-product" type="submit" disabled={saving} className="btn btn-primary">
            {saving ? "Publishing…" : "Publish product"}
          </button>
        </>
      }
    >
      <form id="admin-add-product" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="avendor" className="label">
            Target Store / Seller
          </label>
          <select id="avendor" required value={f.vendorId} onChange={set("vendorId")} className="input font-semibold">
            {stores.map((s) => (
              <option key={s.id} value={s.id}>
                {s.storeName} ({s.status})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="acat" className="label">
            Category
          </label>
          <select id="acat" required value={f.categoryId} onChange={set("categoryId")} className="input">
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="apn" className="label">
            Product name
          </label>
          <input
            id="apn"
            required
            value={f.name}
            onChange={set("name")}
            className="input"
            placeholder="e.g. Sony Alpha A7 IV Mirrorless Camera"
          />
        </div>
        <div>
          <label htmlFor="ap_sku" className="label">
            SKU
          </label>
          <input
            id="ap_sku"
            required
            value={f.sku}
            onChange={set("sku")}
            className="input font-mono"
            placeholder="Unique SKU code"
          />
        </div>
        <div>
          <label htmlFor="ap_st" className="label">
            Initial Stock Units
          </label>
          <input
            id="ap_st"
            type="number"
            min={0}
            value={f.stock}
            onChange={set("stock")}
            className="input num"
            placeholder="e.g. 25"
          />
        </div>
        <PricingInputGroup
          price={f.price}
          compareAtPrice={f.compareAtPrice}
          onPriceChange={(val) => setF((prev) => ({ ...prev, price: val }))}
          onCompareAtPriceChange={(val) => setF((prev) => ({ ...prev, compareAtPrice: val }))}
          required
        />
        <div className="sm:col-span-2">
          <label htmlFor="ap_comm" className="label">
            Admin Commission Rate (%)
          </label>
          <input
            id="ap_comm"
            type="number"
            min={0}
            max={100}
            step="0.5"
            value={f.commissionRate}
            onChange={set("commissionRate")}
            className="input num"
            placeholder="e.g. 10"
          />
          <p className="text-xs text-slate-500 mt-1">Platform commission retained from every sale of this product.</p>
        </div>
        <div className="sm:col-span-2">
          <MultiImageInput
            label="Product Images (Add multiple angles/photos)"
            imageUrls={f.imageUrls}
            onChange={(urls) => setF((prev) => ({ ...prev, imageUrls: urls }))}
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="ap_desc" className="label">
            Description
          </label>
          <textarea
            id="ap_desc"
            rows={3}
            required
            value={f.description}
            onChange={set("description")}
            className="input"
            placeholder="Detailed features, specifications, and warranty info"
          />
        </div>
        <div className="sm:col-span-2">
          <ActionError message={error} />
        </div>
      </form>
    </Dialog>
  );
}

export default function AdminProductsPage() {
  const { pendingProducts, stores, storeName, loading, error, reload } = useAdmin();
  const [activeTab, setActiveTab] = useState<"PENDING" | "APPROVED">("PENDING");
  const [liveProducts, setLiveProducts] = useState<Product[]>([]);
  const [loadingLive, setLoadingLive] = useState(false);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  // Commission rates configured by admin per pending product
  const [rates, setRates] = useState<Record<number, number>>({});

  // Editing commission for live products
  const [editingComm, setEditingComm] = useState<{ product: Product; rate: number } | null>(null);

  const fetchLiveProducts = async () => {
    setLoadingLive(true);
    try {
      const prods = await api.productsByStatus("APPROVED");
      setLiveProducts(prods);
    } catch {
      // Fallback
      api.liveProducts().then(setLiveProducts).catch(() => {});
    } finally {
      setLoadingLive(false);
    }
  };

  useEffect(() => {
    if (activeTab === "APPROVED") {
      fetchLiveProducts();
    }
  }, [activeTab]);

  const decide = async (p: Product, approve: boolean, customRate?: number) => {
    setBusy(p.id);
    setActionError(null);
    try {
      const comm = customRate !== undefined ? customRate : (rates[p.id] ?? p.commissionRate ?? 10);
      await api.setProductStatus(p.id, approve ? "APPROVED" : "REJECTED", approve ? comm : undefined);
      setDone(
        approve
          ? `“${p.name}” approved with ${comm}% commission rate.`
          : `“${p.name}” was rejected. The seller can edit and resubmit.`
      );
      await reload();
      if (activeTab === "APPROVED") {
        await fetchLiveProducts();
      }
    } catch (e) {
      setActionError(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const saveLiveCommission = async () => {
    if (!editingComm) return;
    setBusy(editingComm.product.id);
    setActionError(null);
    try {
      await api.setProductCommission(editingComm.product.id, editingComm.rate);
      setDone(`Commission rate for “${editingComm.product.name}” updated to ${editingComm.rate}%.`);
      setEditingComm(null);
      await fetchLiveProducts();
      await reload();
    } catch (e) {
      setActionError(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const storeActive = (vendorId: number) => stores.find((v) => v.id === vendorId)?.status === "ACTIVE";

  return (
    <>
      <PageHeader
        title="Product Moderation & Commissions"
        description="Review seller submissions, fix custom commission rates per item, and manage live product fees."
        actions={
          <button onClick={() => setAdding(true)} className="btn btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" />
            <span>Add product</span>
          </button>
        }
      />

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200 mb-6">
        <button
          onClick={() => setActiveTab("PENDING")}
          className={`pb-3 px-4 text-sm font-bold border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === "PENDING"
              ? "border-slate-900 text-slate-900"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <span>Pending Approvals</span>
          <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">
            {pendingProducts.length}
          </span>
        </button>
        <button
          onClick={() => setActiveTab("APPROVED")}
          className={`pb-3 px-4 text-sm font-bold border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === "APPROVED"
              ? "border-slate-900 text-slate-900"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <span>Live Products & Rates</span>
          {liveProducts.length > 0 && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold">
              {liveProducts.length}
            </span>
          )}
        </button>
      </div>

      <AdminAddProductDialog
        open={adding}
        onClose={() => setAdding(false)}
        onSaved={(created) => setDone(`“${created.name}” created and published directly to store.`)}
      />

      {/* Edit Commission Dialog */}
      {editingComm && (
        <Dialog open={!!editingComm} onClose={() => setEditingComm(null)} title="Update Item Commission">
          <div className="space-y-4">
            <div>
              <p className="font-bold text-slate-900">{editingComm.product.name}</p>
              <p className="text-xs text-slate-500 mt-0.5">
                Store: {storeName(editingComm.product.vendorId)} · Price: {lkr(editingComm.product.price)}
              </p>
            </div>

            <div>
              <label className="label text-xs font-bold text-slate-700">Platform Commission Rate (%)</label>
              <div className="flex items-center gap-2 mt-1">
                <div className="relative w-32">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    value={editingComm.rate}
                    onChange={(e) =>
                      setEditingComm({
                        ...editingComm,
                        rate: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                      })
                    }
                    className="input h-10 text-sm font-bold pl-3 pr-7"
                  />
                  <span className="absolute right-2.5 top-2.5 text-sm font-bold text-slate-400 pointer-events-none">%</span>
                </div>
                <div className="flex items-center gap-1">
                  {[5, 10, 12, 15, 20].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setEditingComm({ ...editingComm, rate: preset })}
                      className={`text-xs font-semibold px-2.5 py-1.5 rounded-lg border transition-colors ${
                        editingComm.rate === preset
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      {preset}%
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Split Preview */}
            <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-slate-500 text-[11px] block">Platform Fee ({editingComm.rate}%)</span>
                <span className="font-bold text-emerald-700 mt-0.5 block num">
                  {lkr(editingComm.product.price * (editingComm.rate / 100))}
                </span>
              </div>
              <div>
                <span className="text-slate-500 text-[11px] block">Seller Receives ({100 - editingComm.rate}%)</span>
                <span className="font-bold text-slate-900 mt-0.5 block num">
                  {lkr(editingComm.product.price * (1 - editingComm.rate / 100))}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setEditingComm(null)} className="btn btn-secondary text-xs">
                Cancel
              </button>
              <button
                onClick={saveLiveCommission}
                disabled={busy === editingComm.product.id}
                className="btn btn-primary text-xs"
              >
                Save Commission
              </button>
            </div>
          </div>
        </Dialog>
      )}

      {done && (
        <div className="mb-6 rounded-lg border border-positive/30 bg-positive-tint px-5 py-3.5 font-semibold text-positive" role="status">
          {done}
        </div>
      )}
      <div className="mb-4">
        <ActionError message={actionError} />
      </div>

      {activeTab === "PENDING" ? (
        <LoadState loading={loading} error={error} onRetry={reload}>
          {pendingProducts.length === 0 ? (
            <div className="card px-6 py-16 text-center">
              <p className="text-[17px] font-bold">Nothing waiting for approval</p>
              <p className="text-ink-2 mt-1.5">New products from sellers appear here as soon as they&rsquo;re submitted.</p>
              <button onClick={() => setAdding(true)} className="btn btn-primary mt-4">
                Add product
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {pendingProducts.map((p) => {
                const currentRate = rates[p.id] ?? p.commissionRate ?? 10;
                const platformCut = p.price * (currentRate / 100);
                const sellerCut = p.price - platformCut;

                return (
                  <article key={p.id} className="card p-5 sm:p-6 grid gap-5 sm:grid-cols-[140px_1fr_auto] sm:items-start">
                    <div className="flex flex-col gap-2">
                      <div className="aspect-[4/3] sm:w-[140px] rounded-xl bg-tile overflow-hidden relative border border-slate-200">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {p.imageUrls[0] && <img src={p.imageUrls[0]} alt="" className="w-full h-full object-cover" />}
                        {p.imageUrls.length > 1 && (
                          <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-ink/75 text-white">
                            {p.imageUrls.length} imgs
                          </span>
                        )}
                      </div>
                      {/* Thumbnail gallery strip */}
                      {p.imageUrls.length > 1 && (
                        <div className="flex items-center gap-1 overflow-x-auto py-0.5 sm:max-w-[140px]">
                          {p.imageUrls.slice(0, 4).map((url, idx) => (
                            <div key={idx} className="w-7 h-7 rounded border border-line bg-tile overflow-hidden shrink-0">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={url} alt="" className="w-full h-full object-cover" />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-brand bg-brand-tint px-2 py-0.5 rounded">
                          {storeName(p.vendorId)}
                        </span>
                        <span className="font-mono text-xs text-slate-500">{p.sku}</span>
                      </div>
                      <h2 className="text-lg font-bold text-slate-900 mt-1">{p.name}</h2>
                      <p className="text-sm text-slate-600 mt-1 line-clamp-2 leading-relaxed">{p.description}</p>
                      
                      <div className="mt-2.5 flex items-baseline gap-2">
                        <span className="text-base font-extrabold text-slate-900 num">{lkr(p.price)}</span>
                        {p.compareAtPrice ? (
                          <span className="text-xs text-slate-400 line-through num">MRP {lkr(p.compareAtPrice)}</span>
                        ) : null}
                      </div>

                      {/* Manual Commission Fix & Split Calculator */}
                      <div className="mt-4 p-4 rounded-xl border border-slate-200 bg-slate-50/70">
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                          <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                            <Percent className="w-3.5 h-3.5 text-brand" />
                            <span>Fix Commission for this Item:</span>
                          </label>
                          <div className="flex items-center gap-1">
                            {[5, 10, 12, 15, 20].map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                onClick={() => setRates((prev) => ({ ...prev, [p.id]: preset }))}
                                className={`text-[11px] font-semibold px-2 py-0.5 rounded border transition-colors ${
                                  currentRate === preset
                                    ? "bg-slate-900 text-white border-slate-900"
                                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                                }`}
                              >
                                {preset}%
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                          <div className="relative w-28 shrink-0">
                            <input
                              type="number"
                              min="0"
                              max="100"
                              step="0.5"
                              value={currentRate}
                              onChange={(e) =>
                                setRates((prev) => ({
                                  ...prev,
                                  [p.id]: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                                }))
                              }
                              className="input h-9 text-xs font-bold pl-3 pr-7"
                            />
                            <span className="absolute right-2.5 top-2.5 text-xs font-bold text-slate-400 pointer-events-none">%</span>
                          </div>

                          {/* Real-time automatic split preview */}
                          <div className="flex-1 grid grid-cols-2 gap-2 text-xs">
                            <div className="p-2 rounded-lg bg-white border border-slate-200">
                              <span className="text-[10.5px] text-slate-500 font-medium block">Admin Commission ({currentRate}%)</span>
                              <span className="font-bold text-emerald-700 mt-0.5 block num">{lkr(platformCut)}</span>
                            </div>
                            <div className="p-2 rounded-lg bg-white border border-slate-200">
                              <span className="text-[10.5px] text-slate-500 font-medium block">Seller Net ({100 - currentRate}%)</span>
                              <span className="font-bold text-slate-900 mt-0.5 block num">{lkr(sellerCut)}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {!storeActive(p.vendorId) && (
                        <p className="mt-3 text-xs font-semibold text-warning">
                          ⚠️ This seller&rsquo;s store is not active yet. Product will be live once the store is approved.
                        </p>
                      )}
                    </div>

                    <div className="flex sm:flex-col gap-2 shrink-0">
                      <button
                        onClick={() => decide(p, true, currentRate)}
                        disabled={busy === p.id}
                        className="btn btn-primary text-xs font-semibold px-4 py-2"
                      >
                        Approve with {currentRate}%
                      </button>
                      <button
                        onClick={() => decide(p, false)}
                        disabled={busy === p.id}
                        className="btn btn-danger text-xs font-semibold px-4 py-2"
                      >
                        Reject
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </LoadState>
      ) : (
        /* LIVE PRODUCTS & COMMISSIONS TABLE */
        <div className="card overflow-x-auto">
          {loadingLive ? (
            <div className="p-12 text-center text-sm font-medium text-slate-500">Loading catalog products...</div>
          ) : liveProducts.length === 0 ? (
            <div className="p-12 text-center text-sm text-slate-500">No active products found in the catalog.</div>
          ) : (
            <table className="data-table w-full">
              <thead>
                <tr>
                  <th className="w-[30%]">Product</th>
                  <th className="w-[18%]">Store</th>
                  <th className="w-[14%] text-right">Price</th>
                  <th className="w-[14%] text-center">Commission Rate</th>
                  <th className="w-[14%] text-right">Payout Split</th>
                  <th className="w-[10%] text-right pr-6">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {liveProducts.map((p) => {
                  const comm = p.commissionRate ?? 10;
                  const adminFee = p.price * (comm / 100);
                  const sellerCut = p.price - adminFee;

                  return (
                    <tr key={p.id}>
                      <td className="align-top py-3.5">
                        <p className="font-bold text-slate-900 text-sm">{p.name}</p>
                        <p className="text-xs text-slate-500 font-mono mt-0.5">{p.sku}</p>
                      </td>
                      <td className="align-top py-3.5 text-xs font-semibold text-slate-700">
                        {storeName(p.vendorId)}
                      </td>
                      <td className="align-top py-3.5 text-right font-bold text-slate-900 num text-sm">
                        {lkr(p.price)}
                      </td>
                      <td className="align-top py-3.5 text-center">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 num">
                          {comm}%
                        </span>
                      </td>
                      <td className="align-top py-3.5 text-right text-xs">
                        <span className="block font-bold text-emerald-700 num">Fee: {lkr(adminFee)}</span>
                        <span className="block text-slate-500 font-medium num mt-0.5">Net: {lkr(sellerCut)}</span>
                      </td>
                      <td className="align-top py-3.5 text-right pr-6">
                        <button
                          onClick={() => setEditingComm({ product: p, rate: comm })}
                          className="btn btn-sm btn-secondary text-xs"
                        >
                          Edit Rate
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}
    </>
  );
}
