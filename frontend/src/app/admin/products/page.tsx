"use client";

import { useEffect, useState } from "react";
import { Building2, Check, Edit2, FolderTree, Percent, Plus, Power, ShieldCheck, Store, Trash2 } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { useAdmin } from "@/lib/console-state";
import { lkr } from "@/lib/format";
import { Category, Product } from "@/lib/types";
import { ActionError, LoadState, PageHeader, Tabs } from "@/components/console/ConsoleShell";
import { Dialog } from "@/components/ui/Dialog";
import { MultiImageInput } from "@/components/ui/MultiImageInput";
import { PricingInputGroup } from "@/components/console/PricingInputGroup";

type SellMode = "OFFICIAL" | "SELLER";

const BLANK = {
  sellMode: "OFFICIAL" as SellMode,
  vendorId: "",
  categoryId: "",
  name: "",
  sku: "",
  price: "",
  compareAtPrice: "",
  commissionRate: "0",
  stock: "",
  imageUrls: [] as string[],
  description: "",
};

function AdminAddProductDialog({
  open,
  onClose,
  onSaved,
  onCategoryCreated,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: (p: Product) => void;
  onCategoryCreated?: () => void;
}) {
  const { stores, platformStore, reload } = useAdmin();
  const sellerStores = stores.filter((s) => !s.platformOwned);
  const [resolvedPlatformStore, setResolvedPlatformStore] = useState(platformStore);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingCats, setLoadingCats] = useState(false);
  const [f, setF] = useState(BLANK);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [creatingCat, setCreatingCat] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [savingCat, setSavingCat] = useState(false);

  const loadActiveCategories = async (preferredId?: string) => {
    setLoadingCats(true);
    try {
      const cats = await api.categories();
      const list = cats ?? [];
      setCategories(list);
      setF((prev) => {
        const candidate = preferredId ?? prev.categoryId;
        const stillValid = list.some((c) => String(c.id) === candidate);
        return {
          ...prev,
          categoryId: stillValid ? candidate : (list[0] ? String(list[0].id) : ""),
        };
      });
    } catch (err) {
      setCategories([]);
      setError(errorMessage(err));
    } finally {
      setLoadingCats(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    setError(null);
    setCreatingCat(false);
    setNewCatName("");
    loadActiveCategories();

    if (platformStore) {
      setResolvedPlatformStore(platformStore);
      setF((prev) => {
        if (prev.sellMode === "OFFICIAL") {
          return { ...prev, vendorId: String(platformStore.id), commissionRate: "0" };
        }
        const firstSeller = sellerStores[0];
        const validSeller = sellerStores.some((s) => String(s.id) === prev.vendorId);
        return {
          ...prev,
          vendorId: validSeller ? prev.vendorId : String(firstSeller?.id ?? ""),
          commissionRate: prev.commissionRate || String(firstSeller?.commissionPercent ?? 10),
        };
      });
    } else {
      api.ensurePlatformStore()
        .then((ps) => {
          setResolvedPlatformStore(ps);
          setF((prev) =>
            prev.sellMode === "OFFICIAL"
              ? { ...prev, vendorId: String(ps.id), commissionRate: "0" }
              : prev
          );
          reload().catch(() => {});
        })
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, platformStore, stores.length]);

  const switchMode = async (mode: SellMode) => {
    setError(null);
    if (mode === "OFFICIAL") {
      let ps = resolvedPlatformStore;
      if (!ps) {
        try {
          ps = await api.ensurePlatformStore();
          setResolvedPlatformStore(ps);
          await reload();
        } catch (err) {
          setError(errorMessage(err));
          return;
        }
      }
      setF((prev) => ({
        ...prev,
        sellMode: "OFFICIAL",
        vendorId: ps ? String(ps.id) : "",
        commissionRate: "0",
      }));
    } else {
      const firstSeller = sellerStores[0];
      setF((prev) => ({
        ...prev,
        sellMode: "SELLER",
        vendorId: firstSeller ? String(firstSeller.id) : "",
        commissionRate: String(firstSeller?.commissionPercent ?? 10),
      }));
    }
  };

  const handleQuickCreateCategory = async () => {
    const trimmed = newCatName.trim();
    if (!trimmed) return;
    setSavingCat(true);
    setError(null);
    try {
      const created = await api.createCategory({ name: trimmed, active: true });
      setNewCatName("");
      setCreatingCat(false);
      await loadActiveCategories(String(created.id));
      onCategoryCreated?.();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSavingCat(false);
    }
  };

  const set = (k: keyof typeof BLANK) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setF((prev) => ({ ...prev, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    let targetVendorId = f.vendorId ? Number(f.vendorId) : 0;
    if (f.sellMode === "OFFICIAL" && !targetVendorId) {
      try {
        const ps = resolvedPlatformStore ?? (await api.ensurePlatformStore());
        setResolvedPlatformStore(ps);
        targetVendorId = ps.id;
      } catch (err) {
        setError(errorMessage(err));
        return;
      }
    }
    if (!targetVendorId || !f.categoryId) {
      setError("Please select a target store and an active category.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const validImages = f.imageUrls.map((u) => u.trim()).filter((u) => u.length > 0);
      const created = await api.createProduct({
        vendorId: targetVendorId,
        categoryId: Number(f.categoryId),
        name: f.name.trim(),
        sku: f.sku.trim(),
        description: f.description.trim(),
        price: Number(f.price),
        compareAtPrice: f.compareAtPrice ? Number(f.compareAtPrice) : undefined,
        imageUrls: validImages,
      });

      // Admin added products are auto-approved directly into the catalog
      const commRate = f.sellMode === "OFFICIAL" ? 0 : (f.commissionRate ? Number(f.commissionRate) : 10);
      await api.setProductStatus(created.id, "APPROVED", commRate).catch(() => {});
      if (f.stock) {
        await api.setStock(created.id, targetVendorId, Number(f.stock)).catch(() => {});
      }

      await reload();
      setF({
        ...BLANK,
        vendorId: resolvedPlatformStore ? String(resolvedPlatformStore.id) : "",
      });
      onSaved(created);
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const officialStoreName = resolvedPlatformStore?.storeName ?? "Hashnate Official";

  return (
    <Dialog
      open={open}
      onClose={onClose}
      width="lg"
      title="Add a product (Admin)"
      description="Publish directly under the Platform Official Store or on behalf of any seller store. Admin-added products go live immediately."
      footer={
        <>
          <button type="button" onClick={onClose} className="btn btn-secondary">
            Cancel
          </button>
          <button
            form="admin-add-product"
            type="submit"
            disabled={
              saving ||
              loadingCats ||
              categories.length === 0 ||
              !f.categoryId ||
              (f.sellMode === "SELLER" && !f.vendorId)
            }
            className="btn btn-primary"
          >
            {saving ? "Publishing…" : "Publish product"}
          </button>
        </>
      }
    >
      <form id="admin-add-product" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <span className="label">Selling Mode</span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => switchMode("OFFICIAL")}
              className={`p-3 rounded-xl border text-left transition-all flex items-start gap-3 ${
                f.sellMode === "OFFICIAL"
                  ? "border-[#0D2459] bg-[#0D2459] text-white shadow-xs"
                  : "border-[#DCE6F5] bg-white text-[#1A3870] hover:bg-[#F7FAFE]"
              }`}
            >
              <Building2 className={`w-5 h-5 mt-0.5 shrink-0 ${f.sellMode === "OFFICIAL" ? "text-emerald-300" : "text-brand"}`} />
              <div className="min-w-0">
                <p className="text-sm font-bold leading-tight">Platform Own Store</p>
                <p className={`text-xs mt-0.5 ${f.sellMode === "OFFICIAL" ? "text-blue-200" : "text-[#64748B]"}`}>
                  Sell directly as {officialStoreName} (0% fee)
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => switchMode("SELLER")}
              className={`p-3 rounded-xl border text-left transition-all flex items-start gap-3 ${
                f.sellMode === "SELLER"
                  ? "border-[#0D2459] bg-[#0D2459] text-white shadow-xs"
                  : "border-[#DCE6F5] bg-white text-[#1A3870] hover:bg-[#F7FAFE]"
              }`}
            >
              <Store className={`w-5 h-5 mt-0.5 shrink-0 ${f.sellMode === "SELLER" ? "text-sky-300" : "text-[#526586]"}`} />
              <div className="min-w-0">
                <p className="text-sm font-bold leading-tight">Existing Seller Store</p>
                <p className={`text-xs mt-0.5 ${f.sellMode === "SELLER" ? "text-blue-200" : "text-[#64748B]"}`}>
                  Publish into a seller&rsquo;s shop ({sellerStores.length} stores)
                </p>
              </div>
            </button>
          </div>
        </div>

        <div>
          {f.sellMode === "OFFICIAL" ? (
            <div>
              <label className="label">Storefront Seller Name</label>
              <div className="input flex items-center justify-between bg-emerald-50/60 border-emerald-200 text-[#0D2459] font-bold">
                <span className="truncate">{officialStoreName}</span>
                <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-600 text-white shrink-0">
                  Official
                </span>
              </div>
            </div>
          ) : (
            <div>
              <label htmlFor="avendor" className="label">
                Target Store / Seller
              </label>
              <select
                id="avendor"
                required
                value={f.vendorId}
                onChange={(e) => {
                  const chosen = sellerStores.find((s) => String(s.id) === e.target.value);
                  setF((prev) => ({
                    ...prev,
                    vendorId: e.target.value,
                    commissionRate: String(chosen?.commissionPercent ?? 10),
                  }));
                }}
                className="input font-semibold"
              >
                {sellerStores.length === 0 && <option value="">No third-party seller stores found</option>}
                {sellerStores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.storeName} ({s.status})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="acat" className="label mb-0">
              Category
            </label>
            <button
              type="button"
              onClick={() => setCreatingCat((v) => !v)}
              className="text-xs font-semibold text-brand hover:underline"
            >
              {creatingCat ? "Cancel" : "+ New Category"}
            </button>
          </div>
          {creatingCat ? (
            <div className="flex gap-2">
              <input
                type="text"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="e.g. Home Appliances"
                className="input flex-1"
              />
              <button
                type="button"
                onClick={handleQuickCreateCategory}
                disabled={savingCat || !newCatName.trim()}
                className="btn btn-primary btn-sm shrink-0"
              >
                {savingCat ? "Adding…" : "Add"}
              </button>
            </div>
          ) : (
            <select
              id="acat"
              required
              disabled={loadingCats || categories.length === 0}
              value={f.categoryId}
              onChange={set("categoryId")}
              className="input"
            >
              {loadingCats && <option value="">Loading categories…</option>}
              {!loadingCats && categories.length === 0 && <option value="">No active categories found</option>}
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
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
          {f.sellMode === "OFFICIAL" ? (
            <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50/70 text-xs text-emerald-900">
              <span className="font-bold">Direct Platform Sale (0% Third-Party Commission):</span>{" "}
              100% of sales revenue from this product stays with {officialStoreName}.
            </div>
          ) : (
            <>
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
              <p className="text-xs text-[#64748B] mt-1">Platform commission retained from every sale of this product.</p>
            </>
          )}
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

function AdminEditProductDialog({
  product,
  onClose,
  onSaved,
}: {
  product: Product | null;
  onClose: () => void;
  onSaved: (updated: Product) => void;
}) {
  const [cats, setCats] = useState<Category[]>([]);
  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [price, setPrice] = useState("");
  const [compareAtPrice, setCompareAtPrice] = useState("");
  const [stock, setStock] = useState("");
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!product) return;
    setName(product.name || "");
    setSku(product.sku || "");
    setCategoryId(product.categoryId ? String(product.categoryId) : "");
    setPrice(product.price ? String(product.price) : "");
    setCompareAtPrice(product.compareAtPrice ? String(product.compareAtPrice) : "");
    setStock(product.stock !== undefined ? String(product.stock) : "0");
    setImageUrls(product.imageUrls || []);
    setDescription(product.description || "");
    setError(null);
    api.categories().then(setCats).catch(() => {});
  }, [product]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    if (!categoryId) {
      setError("Please select a category.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const validImages = imageUrls.map((u) => u.trim()).filter((u) => u.length > 0);
      const stockVal = Math.max(0, Number(stock) || 0);
      const updated = await api.updateProduct(product.id, {
        name: name.trim(),
        categoryId: Number(categoryId),
        sku: sku.trim(),
        description: description.trim(),
        price: Number(price),
        compareAtPrice: compareAtPrice ? Number(compareAtPrice) : undefined,
        imageUrls: validImages,
        stock: stockVal,
      });
      await api.setStock(product.id, product.vendorId, stockVal).catch(() => {});
      onSaved(updated);
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={!!product}
      onClose={onClose}
      width="lg"
      title={product ? `Edit “${product.name}”` : "Edit Product"}
      description="Update product details, pricing, stock, or images."
      footer={
        <>
          <button type="button" onClick={onClose} className="btn btn-secondary">
            Cancel
          </button>
          <button type="submit" form="admin-edit-product-form" disabled={saving} className="btn btn-primary">
            {saving ? "Saving…" : "Save Changes"}
          </button>
        </>
      }
    >
      <form id="admin-edit-product-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="ep_name" className="label">Product Name</label>
          <input
            id="ep_name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="input"
          />
        </div>
        <div>
          <label htmlFor="ep_sku" className="label">SKU</label>
          <input
            id="ep_sku"
            required
            value={sku}
            onChange={(e) => setSku(e.target.value)}
            className="input font-mono"
          />
        </div>
        <div>
          <label htmlFor="ep_cat" className="label">Category</label>
          <select
            id="ep_cat"
            required
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="input"
          >
            <option value="">Select category…</option>
            {cats.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <PricingInputGroup
            price={price}
            compareAtPrice={compareAtPrice}
            onPriceChange={setPrice}
            onCompareAtPriceChange={setCompareAtPrice}
          />
        </div>
        <div>
          <label htmlFor="ep_stock" className="label">Available Stock</label>
          <input
            id="ep_stock"
            type="number"
            min="0"
            value={stock}
            onChange={(e) => setStock(e.target.value)}
            className="input"
          />
        </div>
        <div className="sm:col-span-2">
          <MultiImageInput
            label="Product Images"
            imageUrls={imageUrls}
            onChange={setImageUrls}
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="ep_desc" className="label">Description</label>
          <textarea
            id="ep_desc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="input"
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
  const { pendingProducts, stores, platformStore, storeName, loading, error, reload } = useAdmin();
  const [activeTab, setActiveTab] = useState<"PENDING" | "OFFICIAL" | "SELLER" | "CATEGORIES">("PENDING");
  const [liveProducts, setLiveProducts] = useState<Product[]>([]);
  const [loadingLive, setLoadingLive] = useState(false);
  const [allCategories, setAllCategories] = useState<Category[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [newCatDesc, setNewCatDesc] = useState("");
  const [catBusy, setCatBusy] = useState(false);
  const [editingCategory, setEditingCategory] = useState<{ id: number; name: string; description: string } | null>(null);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Product | null>(null);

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

  const fetchAllCategories = async () => {
    setLoadingCategories(true);
    try {
      const cats = await api.allCategories();
      setAllCategories(cats ?? []);
    } catch (e) {
      setActionError(errorMessage(e));
    } finally {
      setLoadingCategories(false);
    }
  };

  useEffect(() => {
    fetchLiveProducts();
  }, []);

  useEffect(() => {
    if (activeTab === "OFFICIAL" || activeTab === "SELLER") {
      fetchLiveProducts();
    } else if (activeTab === "CATEGORIES") {
      fetchAllCategories();
    }
  }, [activeTab]);

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setCatBusy(true);
    setActionError(null);
    try {
      const created = await api.createCategory({
        name: newCatName.trim(),
        description: newCatDesc.trim() || undefined,
        active: true,
      });
      setNewCatName("");
      setNewCatDesc("");
      setDone(`Category “${created.name}” created.`);
      await fetchAllCategories();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setCatBusy(false);
    }
  };

  const handleSaveCategoryEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory || !editingCategory.name.trim()) return;
    setCatBusy(true);
    setActionError(null);
    try {
      const updated = await api.updateCategory(editingCategory.id, {
        name: editingCategory.name.trim(),
        description: editingCategory.description.trim(),
      });
      setEditingCategory(null);
      setDone(`Category “${updated.name}” updated.`);
      await fetchAllCategories();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setCatBusy(false);
    }
  };

  const toggleCategoryActive = async (cat: Category) => {
    setBusy(cat.id);
    setActionError(null);
    try {
      const updated = await api.setCategoryStatus(cat.id, !cat.active);
      setDone(`Category “${updated.name}” ${updated.active ? "activated" : "deactivated"}.`);
      await fetchAllCategories();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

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
      if (activeTab === "OFFICIAL" || activeTab === "SELLER") {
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

  const handleDeleteProduct = async () => {
    if (!confirmDelete) return;
    setBusy(confirmDelete.id);
    setActionError(null);
    try {
      await api.deleteProduct(confirmDelete.id);
      setDone(`“${confirmDelete.name}” deleted from catalog.`);
      setConfirmDelete(null);
      await fetchLiveProducts();
      await reload();
    } catch (e) {
      setActionError(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const officialProducts = liveProducts.filter((p) => platformStore?.id === p.vendorId);
  const sellerProducts = liveProducts.filter((p) => platformStore?.id !== p.vendorId);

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
      <div className="flex flex-wrap gap-2 border-b border-[#DCE6F5] mb-6">
        <button
          onClick={() => setActiveTab("PENDING")}
          className={`pb-3 px-4 text-sm font-bold border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === "PENDING"
              ? "border-[#0D2459] text-[#0D2459]"
              : "border-transparent text-[#64748B] hover:text-[#1A3870]"
          }`}
        >
          <span>Pending Approvals</span>
          <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">
            {pendingProducts.length}
          </span>
        </button>
        <button
          onClick={() => setActiveTab("OFFICIAL")}
          className={`pb-3 px-4 text-sm font-bold border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === "OFFICIAL"
              ? "border-[#0D2459] text-[#0D2459]"
              : "border-transparent text-[#64748B] hover:text-[#1A3870]"
          }`}
        >
          <Building2 className="w-4 h-4 text-emerald-600" />
          <span>Official Store (Own)</span>
          <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold">
            {officialProducts.length}
          </span>
        </button>
        <button
          onClick={() => setActiveTab("SELLER")}
          className={`pb-3 px-4 text-sm font-bold border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === "SELLER"
              ? "border-[#0D2459] text-[#0D2459]"
              : "border-transparent text-[#64748B] hover:text-[#1A3870]"
          }`}
        >
          <Store className="w-4 h-4 text-[#1B6CF2]" />
          <span>Seller Products &amp; Rates</span>
          <span className="text-xs px-2 py-0.5 rounded-full bg-[#EEF3FA] text-[#2D4E8A] font-bold">
            {sellerProducts.length}
          </span>
        </button>
        <button
          onClick={() => setActiveTab("CATEGORIES")}
          className={`pb-3 px-4 text-sm font-bold border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === "CATEGORIES"
              ? "border-[#0D2459] text-[#0D2459]"
              : "border-transparent text-[#64748B] hover:text-[#1A3870]"
          }`}
        >
          <FolderTree className="w-4 h-4" />
          <span>Categories</span>
          {allCategories.length > 0 && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-[#EEF3FA] text-[#2D4E8A] font-bold">
              {allCategories.length}
            </span>
          )}
        </button>
      </div>

      <AdminAddProductDialog
        open={adding}
        onClose={() => setAdding(false)}
        onSaved={async (created) => {
          setDone(`“${created.name}” created and published directly to store.`);
          await fetchLiveProducts();
          setActiveTab(platformStore?.id === created.vendorId ? "OFFICIAL" : "SELLER");
        }}
        onCategoryCreated={() => {
          if (activeTab === "CATEGORIES") fetchAllCategories();
        }}
      />

      <AdminEditProductDialog
        product={editingProduct}
        onClose={() => setEditingProduct(null)}
        onSaved={async (updated) => {
          setDone(`“${updated.name}” updated.`);
          await fetchLiveProducts();
          await reload();
        }}
      />

      {/* Confirm Delete Product Dialog */}
      {confirmDelete && (
        <Dialog open={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="Delete Product">
          <div className="space-y-4">
            <p className="text-sm text-[#334155]">
              Are you sure you want to permanently delete{" "}
              <strong className="text-[#0D2459]">{confirmDelete.name}</strong>? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setConfirmDelete(null)} className="btn btn-secondary text-xs">
                Cancel
              </button>
              <button
                onClick={handleDeleteProduct}
                disabled={busy === confirmDelete.id}
                className="btn btn-danger text-xs"
              >
                {busy === confirmDelete.id ? "Deleting…" : "Delete Product"}
              </button>
            </div>
          </div>
        </Dialog>
      )}

      {/* Edit Commission Dialog */}
      {editingComm && (
        <Dialog open={!!editingComm} onClose={() => setEditingComm(null)} title="Update Item Commission">
          <div className="space-y-4">
            <div>
              <p className="font-bold text-[#0D2459]">{editingComm.product.name}</p>
              <p className="text-xs text-[#64748B] mt-0.5">
                Store: {storeName(editingComm.product.vendorId)} · Price: {lkr(editingComm.product.price)}
              </p>
            </div>

            <div>
              <label className="label text-xs font-bold text-[#2D4E8A]">Platform Commission Rate (%)</label>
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
                  <span className="absolute right-2.5 top-2.5 text-sm font-bold text-[#8FA5C0] pointer-events-none">%</span>
                </div>
                <div className="flex items-center gap-1">
                  {[5, 10, 12, 15, 20].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setEditingComm({ ...editingComm, rate: preset })}
                      className={`text-xs font-semibold px-2.5 py-1.5 rounded-lg border transition-colors ${
                        editingComm.rate === preset
                          ? "bg-[#0D2459] text-white border-[#0D2459]"
                          : "bg-white text-[#526586] border-[#DCE6F5] hover:bg-[#F7FAFE]"
                      }`}
                    >
                      {preset}%
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Split Preview */}
            <div className="p-3.5 rounded-xl border border-[#DCE6F5] bg-[#F7FAFE] grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-[#64748B] text-[11px] block">Platform Fee ({editingComm.rate}%)</span>
                <span className="font-bold text-emerald-700 mt-0.5 block num">
                  {lkr(editingComm.product.price * (editingComm.rate / 100))}
                </span>
              </div>
              <div>
                <span className="text-[#64748B] text-[11px] block">Seller Receives ({100 - editingComm.rate}%)</span>
                <span className="font-bold text-[#0D2459] mt-0.5 block num">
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
                      <div className="aspect-[4/3] sm:w-[140px] rounded-xl bg-tile overflow-hidden relative border border-[#DCE6F5]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {p.imageUrls[0] && <img src={p.imageUrls[0]} alt="" referrerPolicy="no-referrer" className="w-full h-full object-contain p-1" />}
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
                              <img src={url} alt="" referrerPolicy="no-referrer" className="w-full h-full object-contain p-0.5" />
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
                        <span className="font-mono text-xs text-[#64748B]">{p.sku}</span>
                      </div>
                      <h2 className="text-lg font-bold text-[#0D2459] mt-1">{p.name}</h2>
                      <p className="text-sm text-[#526586] mt-1 line-clamp-2 leading-relaxed">{p.description}</p>
                      
                      <div className="mt-2.5 flex items-baseline gap-2">
                        <span className="text-base font-extrabold text-[#0D2459] num">{lkr(p.price)}</span>
                        {p.compareAtPrice ? (
                          <span className="text-xs text-[#8FA5C0] line-through num">MRP {lkr(p.compareAtPrice)}</span>
                        ) : null}
                      </div>

                      {/* Manual Commission Fix & Split Calculator */}
                      <div className="mt-4 p-4 rounded-xl border border-[#DCE6F5] bg-[#F7FAFE]/70">
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                          <label className="text-xs font-bold text-[#1A3870] flex items-center gap-1.5">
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
                                    ? "bg-[#0D2459] text-white border-[#0D2459]"
                                    : "bg-white text-[#526586] border-[#DCE6F5] hover:bg-[#EEF3FA]"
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
                            <span className="absolute right-2.5 top-2.5 text-xs font-bold text-[#8FA5C0] pointer-events-none">%</span>
                          </div>

                          {/* Real-time automatic split preview */}
                          <div className="flex-1 grid grid-cols-2 gap-2 text-xs">
                            <div className="p-2 rounded-lg bg-white border border-[#DCE6F5]">
                              <span className="text-[10.5px] text-[#64748B] font-medium block">Admin Commission ({currentRate}%)</span>
                              <span className="font-bold text-emerald-700 mt-0.5 block num">{lkr(platformCut)}</span>
                            </div>
                            <div className="p-2 rounded-lg bg-white border border-[#DCE6F5]">
                              <span className="text-[10.5px] text-[#64748B] font-medium block">Seller Net ({100 - currentRate}%)</span>
                              <span className="font-bold text-[#0D2459] mt-0.5 block num">{lkr(sellerCut)}</span>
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
                      <button
                        onClick={() => setEditingProduct(p)}
                        disabled={busy === p.id}
                        title="Edit product"
                        className="btn btn-secondary text-xs font-semibold px-3 py-2"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        onClick={() => setConfirmDelete(p)}
                        disabled={busy === p.id}
                        title="Delete product"
                        className="btn btn-secondary text-xs font-semibold px-3 py-2 text-critical hover:bg-critical-tint"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </LoadState>
      ) : activeTab === "OFFICIAL" ? (
        /* OFFICIAL STORE (OWN PRODUCTS) TABLE */
        <div className="card overflow-x-auto">
          {loadingLive ? (
            <div className="p-12 text-center text-sm font-medium text-[#64748B]">Loading official store products...</div>
          ) : officialProducts.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-sm font-semibold text-[#0D2459]">No Official Store products yet</p>
              <p className="text-xs text-[#64748B] mt-1">Products you add as your own Official Store items appear here (0% commission).</p>
              <button onClick={() => setAdding(true)} className="btn btn-primary text-xs mt-4">
                Add Official Product
              </button>
            </div>
          ) : (
            <table className="data-table w-full">
              <thead>
                <tr>
                  <th className="w-[38%]">Product</th>
                  <th className="w-[18%]">Category</th>
                  <th className="w-[16%] text-right">Price</th>
                  <th className="w-[14%] text-center">Mode</th>
                  <th className="w-[14%] text-right pr-6">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3FA]">
                {officialProducts.map((p) => (
                  <tr key={p.id}>
                    <td className="align-middle py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-lg bg-tile border border-[#DCE6F5] overflow-hidden shrink-0">
                          {p.imageUrls[0] ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={p.imageUrls[0]} alt="" referrerPolicy="no-referrer" className="w-full h-full object-contain p-0.5" />
                          ) : null}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-[#0D2459] text-sm truncate max-w-[260px]">{p.name}</p>
                          <p className="text-xs text-[#64748B] font-mono mt-0.5">{p.sku}</p>
                        </div>
                      </div>
                    </td>
                    <td className="align-middle py-3.5 text-xs font-semibold text-[#2D4E8A]">
                      {p.categoryName || "General"}
                    </td>
                    <td className="align-middle py-3.5 text-right font-bold text-[#0D2459] num text-sm">
                      {lkr(p.price)}
                    </td>
                    <td className="align-middle py-3.5 text-center">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Own · 0% Fee
                      </span>
                    </td>
                    <td className="align-middle py-3.5 text-right pr-6 whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-2">
                        <button
                          onClick={() => setEditingProduct(p)}
                          disabled={busy === p.id}
                          title="Edit product"
                          className="btn btn-sm btn-secondary text-xs inline-flex items-center gap-1"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          onClick={() => setConfirmDelete(p)}
                          disabled={busy === p.id}
                          className="btn btn-sm btn-danger text-xs inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ) : activeTab === "SELLER" ? (
        /* SELLER PRODUCTS & COMMISSIONS TABLE */
        <div className="card overflow-x-auto">
          {loadingLive ? (
            <div className="p-12 text-center text-sm font-medium text-[#64748B]">Loading seller products...</div>
          ) : sellerProducts.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-sm font-semibold text-[#0D2459]">No seller products found</p>
              <p className="text-xs text-[#64748B] mt-1">Approved products from third-party sellers appear here with their commission rates.</p>
            </div>
          ) : (
            <table className="data-table w-full">
              <thead>
                <tr>
                  <th className="w-[28%]">Product</th>
                  <th className="w-[16%]">Seller Store</th>
                  <th className="w-[13%] text-right">Price</th>
                  <th className="w-[13%] text-center">Commission</th>
                  <th className="w-[14%] text-right">Payout Split</th>
                  <th className="w-[16%] text-right pr-6">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3FA]">
                {sellerProducts.map((p) => {
                  const comm = p.commissionRate ?? 10;
                  const adminFee = p.price * (comm / 100);
                  const sellerCut = p.price - adminFee;

                  return (
                    <tr key={p.id}>
                      <td className="align-middle py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-lg bg-tile border border-[#DCE6F5] overflow-hidden shrink-0">
                            {p.imageUrls[0] ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={p.imageUrls[0]} alt="" referrerPolicy="no-referrer" className="w-full h-full object-contain p-0.5" />
                            ) : null}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-[#0D2459] text-sm truncate max-w-[220px]">{p.name}</p>
                            <p className="text-xs text-[#64748B] font-mono mt-0.5">{p.sku}</p>
                          </div>
                        </div>
                      </td>
                      <td className="align-middle py-3.5 text-xs font-semibold text-[#2D4E8A]">
                        {storeName(p.vendorId)}
                      </td>
                      <td className="align-middle py-3.5 text-right font-bold text-[#0D2459] num text-sm">
                        {lkr(p.price)}
                      </td>
                      <td className="align-middle py-3.5 text-center">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border num bg-[#EEF3FA] text-[#1B6CF2] border-[#C7DCFD]">
                          {comm}%
                        </span>
                      </td>
                      <td className="align-middle py-3.5 text-right text-xs">
                        <span className="block font-bold text-emerald-700 num">Fee: {lkr(adminFee)}</span>
                        <span className="block text-[#64748B] font-medium num mt-0.5">Net: {lkr(sellerCut)}</span>
                      </td>
                      <td className="align-middle py-3.5 text-right pr-6 whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            onClick={() => setEditingProduct(p)}
                            disabled={busy === p.id}
                            title="Edit product"
                            className="btn btn-sm btn-secondary text-xs inline-flex items-center gap-1"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            onClick={() => setEditingComm({ product: p, rate: comm })}
                            className="btn btn-sm btn-secondary text-xs"
                          >
                            Edit Rate
                          </button>
                          <button
                            onClick={() => setConfirmDelete(p)}
                            disabled={busy === p.id}
                            title="Delete product"
                            className="btn btn-sm btn-danger text-xs inline-flex items-center gap-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      ) : (
        /* CATEGORIES MANAGEMENT */
        <div className="space-y-6">
          <form onSubmit={handleCreateCategory} className="card p-5 grid gap-4 sm:grid-cols-[1fr_1.4fr_auto] sm:items-end">
            <div>
              <label htmlFor="new-cat-name" className="label">New Category Name</label>
              <input
                id="new-cat-name"
                required
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="e.g. Computers & Laptops"
                className="input"
              />
            </div>
            <div>
              <label htmlFor="new-cat-desc" className="label">Description (optional)</label>
              <input
                id="new-cat-desc"
                value={newCatDesc}
                onChange={(e) => setNewCatDesc(e.target.value)}
                placeholder="Brief category description"
                className="input"
              />
            </div>
            <button type="submit" disabled={catBusy || !newCatName.trim()} className="btn btn-primary">
              {catBusy ? "Saving…" : "Create Category"}
            </button>
          </form>

          {editingCategory && (
            <Dialog open={!!editingCategory} onClose={() => setEditingCategory(null)} title="Edit Category">
              <form onSubmit={handleSaveCategoryEdit} className="space-y-4">
                <div>
                  <label htmlFor="edit-cat-name" className="label">Category Name</label>
                  <input
                    id="edit-cat-name"
                    required
                    value={editingCategory.name}
                    onChange={(e) => setEditingCategory({ ...editingCategory, name: e.target.value })}
                    className="input"
                  />
                </div>
                <div>
                  <label htmlFor="edit-cat-desc" className="label">Description</label>
                  <input
                    id="edit-cat-desc"
                    value={editingCategory.description}
                    onChange={(e) => setEditingCategory({ ...editingCategory, description: e.target.value })}
                    className="input"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setEditingCategory(null)} className="btn btn-secondary text-xs">
                    Cancel
                  </button>
                  <button type="submit" disabled={catBusy} className="btn btn-primary text-xs">
                    {catBusy ? "Saving…" : "Save Changes"}
                  </button>
                </div>
              </form>
            </Dialog>
          )}

          <div className="card overflow-x-auto">
            {loadingCategories ? (
              <div className="p-12 text-center text-sm font-medium text-[#64748B]">Loading categories...</div>
            ) : allCategories.length === 0 ? (
              <div className="p-12 text-center text-sm text-[#64748B]">No categories found in the database.</div>
            ) : (
              <table className="data-table w-full">
                <thead>
                  <tr>
                    <th className="w-[8%]">ID</th>
                    <th className="w-[26%]">Category</th>
                    <th className="w-[22%]">Slug</th>
                    <th className="w-[26%]">Description</th>
                    <th className="w-[8%] text-center">Status</th>
                    <th className="w-[10%] text-right pr-6">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF3FA]">
                  {allCategories.map((cat) => (
                    <tr key={cat.id}>
                      <td className="py-3.5 font-mono text-xs text-[#64748B]">#{cat.id}</td>
                      <td className="py-3.5 font-bold text-[#0D2459] text-sm">{cat.name}</td>
                      <td className="py-3.5 font-mono text-xs text-[#64748B]">{cat.slug}</td>
                      <td className="py-3.5 text-xs text-[#526586]">{cat.description || "—"}</td>
                      <td className="py-3.5 text-center">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            cat.active
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-[#EEF3FA] text-[#526586] border border-[#DCE6F5]"
                          }`}
                        >
                          {cat.active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="py-3.5 text-right pr-6">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setEditingCategory({
                                id: cat.id,
                                name: cat.name,
                                description: cat.description || "",
                              })
                            }
                            className="btn btn-sm btn-secondary text-xs"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={busy === cat.id}
                            onClick={() => toggleCategoryActive(cat)}
                            className="btn btn-sm btn-secondary text-xs"
                            title={cat.active ? "Deactivate category" : "Activate category"}
                          >
                            <Power className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </>
  );
}
