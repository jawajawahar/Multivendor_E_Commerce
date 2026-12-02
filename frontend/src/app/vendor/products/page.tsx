"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Download, Edit3, ExternalLink, Eye, EyeOff, FileSpreadsheet, LayoutGrid, List, Package, Plus, RotateCcw, Search, Trash2, UploadCloud } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { useSeller } from "@/lib/console-state";
import { PRODUCT_STATUS } from "@/lib/labels";
import { discountPercent, lkr } from "@/lib/format";
import { Product, ProductStatus } from "@/lib/types";
import { ActionError, LoadState, PageHeader, Tabs } from "@/components/console/ConsoleShell";
import { Dialog } from "@/components/ui/Dialog";
import { MultiImageInput } from "@/components/ui/MultiImageInput";
import { PricingInputGroup } from "@/components/console/PricingInputGroup";
import { StatusMark } from "@/components/ui/StatusMark";

const BLANK = {
  name: "",
  categoryId: "",
  sku: "",
  price: "",
  compareAtPrice: "",
  stock: "",
  imageUrls: [] as string[],
  description: "",
};

function AddProductDialog({ open, onClose, onSaved }: { open: boolean; onClose: () => void; onSaved: (p: Product) => void }) {
  const { store, categories: sellerCategories, reload } = useSeller();
  const [f, setF] = useState(BLANK);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [availableCategories, setAvailableCategories] = useState<typeof sellerCategories>(sellerCategories ?? []);
  const [loadingCats, setLoadingCats] = useState(false);

  useEffect(() => {
    if (open) {
      setError(null);
      setLoadingCats(true);
      api.categories()
        .then((cats) => {
          const list = cats ?? [];
          setAvailableCategories(list);
          setF((prev) => {
            const valid = list.some((c) => String(c.id) === prev.categoryId);
            return { ...prev, categoryId: valid ? prev.categoryId : (list[0] ? String(list[0].id) : "") };
          });
        })
        .catch((err) => {
          const fallback = sellerCategories ?? [];
          setAvailableCategories(fallback);
          if (fallback.length === 0) {
            setError(errorMessage(err));
          }
        })
        .finally(() => setLoadingCats(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const set = (k: keyof typeof BLANK) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setF((prev) => ({ ...prev, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!store) return;
    if (!f.categoryId) {
      setError("Please select an active category before submitting.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const validImages = f.imageUrls.map((u) => u.trim()).filter((u) => u.length > 0);
      const created = await api.createProduct({
        vendorId: store.id,
        categoryId: Number(f.categoryId),
        name: f.name.trim(),
        sku: f.sku.trim(),
        description: f.description.trim(),
        price: Number(f.price),
        compareAtPrice: f.compareAtPrice ? Number(f.compareAtPrice) : undefined,
        imageUrls: validImages,
      });
      if (f.stock) await api.setStock(created.id, store.id, Number(f.stock)).catch(() => {});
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
      title="Add a product"
      description="After you save, the Hashnate admin reviews the product. It appears in the shop once approved."
      footer={
        <>
          <button type="button" onClick={onClose} className="btn btn-secondary">Cancel</button>
          <button
            form="add-product"
            type="submit"
            disabled={saving || loadingCats || availableCategories.length === 0 || !f.categoryId}
            className="btn btn-primary"
          >
            {saving ? "Submitting…" : "Submit for approval"}
          </button>
        </>
      }
    >
      <form id="add-product" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="pn" className="label">Product name</label>
          <input id="pn" required value={f.name} onChange={set("name")} className="input" placeholder="e.g. Sony WH-1000XM5 Wireless Headphones" />
        </div>
        <div>
          <label htmlFor="pc" className="label">Category</label>
          <select
            id="pc"
            required
            disabled={loadingCats || availableCategories.length === 0}
            value={f.categoryId}
            onChange={set("categoryId")}
            className="input font-semibold text-ink bg-white cursor-pointer"
          >
            {loadingCats && <option value="">Loading categories…</option>}
            {!loadingCats && availableCategories.length === 0 && (
              <option value="">No active categories available (contact admin)</option>
            )}
            {availableCategories.map((c) => (
              <option key={c.id} value={String(c.id)} className="bg-white text-ink font-medium py-1">
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="psku" className="label">SKU</label>
          <input id="psku" required value={f.sku} onChange={set("sku")} className="input font-mono" placeholder="Your unique product code" />
        </div>
        <div>
          <label htmlFor="pst" className="label">Units in stock</label>
          <input id="pst" type="number" min={0} value={f.stock} onChange={set("stock")} className="input num" />
        </div>
        <PricingInputGroup
          price={f.price}
          compareAtPrice={f.compareAtPrice}
          onPriceChange={(val) => setF((prev) => ({ ...prev, price: val }))}
          onCompareAtPriceChange={(val) => setF((prev) => ({ ...prev, compareAtPrice: val }))}
          required
        />
        <div className="sm:col-span-2">
          <MultiImageInput
            imageUrls={f.imageUrls}
            onChange={(urls) => setF((prev) => ({ ...prev, imageUrls: urls }))}
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="pdesc" className="label">Description</label>
          <textarea id="pdesc" rows={3} required value={f.description} onChange={set("description")} className="input" />
        </div>
        <div className="sm:col-span-2">
          <ActionError message={error} />
        </div>
      </form>
    </Dialog>
  );
}

function EditProductDialog({
  product,
  currentStock,
  onClose,
  onSaved,
}: {
  product: Product | null;
  currentStock: number;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { store, categories: sellerCategories } = useSeller();
  const [name, setName] = useState(product?.name || "");
  const [categoryId, setCategoryId] = useState(product?.categoryId ? String(product.categoryId) : "");
  const [sku, setSku] = useState(product?.sku || "");
  const [price, setPrice] = useState(String(product?.price || ""));
  const [compareAtPrice, setCompareAtPrice] = useState(String(product?.compareAtPrice || ""));
  const [stockVal, setStockVal] = useState(currentStock);
  const [imageUrls, setImageUrls] = useState<string[]>(product?.imageUrls || []);
  const [description, setDescription] = useState(product?.description || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const availableCategories = sellerCategories ?? [];

  useEffect(() => {
    if (product) {
      setName(product.name || "");
      setCategoryId(product.categoryId ? String(product.categoryId) : (availableCategories[0] ? String(availableCategories[0].id) : ""));
      setSku(product.sku || "");
      setPrice(String(product.price || ""));
      setCompareAtPrice(product.compareAtPrice ? String(product.compareAtPrice) : "");
      setStockVal(currentStock);
      setImageUrls(product.imageUrls || []);
      setDescription(product.description || "");
      setError(null);
    }
  }, [product, currentStock, availableCategories]);

  if (!product) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!store) return;
    setSaving(true);
    setError(null);
    try {
      const validImages = imageUrls.map((u) => u.trim()).filter((u) => u.length > 0);
      
      // Update core product details & stock in catalog database
      await api.updateProduct(product.id, {
        name: name.trim(),
        categoryId: Number(categoryId),
        sku: sku.trim(),
        description: description.trim(),
        price: Number(price),
        compareAtPrice: compareAtPrice ? Number(compareAtPrice) : undefined,
        imageUrls: validImages,
        stock: Math.max(0, Number(stockVal)),
      });

      // Update warehouse stock in inventory service (graceful if microservice is offline)
      await api.setStock(product.id, store.id, Math.max(0, Number(stockVal))).catch(() => {});

      onSaved();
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
      width="lg"
      title={`Edit Product · ${product.name}`}
      description="Update pricing, stock availability, multi-angle photos, and specifications."
      footer={
        <>
          <button type="button" onClick={onClose} className="btn btn-secondary">
            Cancel
          </button>
          <button form="edit-product-form" type="submit" disabled={saving} className="btn btn-primary font-bold">
            {saving ? "Saving Changes…" : "Save Changes"}
          </button>
        </>
      }
    >
      <form id="edit-product-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="edit_pn" className="label">
            Product Name
          </label>
          <input
            id="edit_pn"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="input font-semibold"
          />
        </div>

        <div>
          <label htmlFor="edit_pc" className="label">
            Category
          </label>
          <select
            id="edit_pc"
            required
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="input font-semibold text-ink bg-white cursor-pointer"
          >
            {availableCategories.map((c) => (
              <option key={c.id} value={String(c.id)} className="bg-white text-ink font-medium py-1">
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="edit_psku" className="label">
            SKU Code
          </label>
          <input
            id="edit_psku"
            required
            value={sku}
            onChange={(e) => setSku(e.target.value)}
            className="input font-mono"
          />
        </div>

        <div>
          <label htmlFor="edit_pstock" className="label">
            Warehouse Units in Stock
          </label>
          <input
            id="edit_pstock"
            type="number"
            min={0}
            required
            value={stockVal}
            onChange={(e) => setStockVal(Number(e.target.value))}
            className="input num font-bold text-lg"
          />
        </div>

        <PricingInputGroup
          price={price}
          compareAtPrice={compareAtPrice}
          onPriceChange={setPrice}
          onCompareAtPriceChange={setCompareAtPrice}
          required
        />

        <div className="sm:col-span-2">
          <MultiImageInput
            label="Product Images (Add, reorder, or replace photos)"
            imageUrls={imageUrls}
            onChange={setImageUrls}
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="edit_pdesc" className="label">
            Product Description
          </label>
          <textarea
            id="edit_pdesc"
            rows={3}
            required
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

function BulkUploadDialog({ open, onClose, onImported }: { open: boolean; onClose: () => void; onImported: () => void }) {
  const { store, categories } = useSeller();
  const [csvText, setCsvText] = useState("");
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const downloadSampleTemplate = () => {
    const firstCat = categories[0]?.id ?? "";
    const secondCat = categories[1]?.id ?? firstCat;
    const csvContent =
      "SKU,Name,CategoryId,Price,CompareAtPrice,Stock,ImageUrls,Description\n" +
      `SKU-SAMPLE-01,Sample 4K Studio Microphone,${firstCat},3499,4999,50,https://images.unsplash.com/photo-1590658268037-6bf12165a8df,High clarity studio microphone\n` +
      `SKU-SAMPLE-02,Sample Wireless Mouse,${secondCat},1299,1999,100,https://images.unsplash.com/photo-1527864550417-7fd91fc51a46,Ergonomic 2.4GHz wireless mouse\n`;
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "sample_product_import.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const processImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!store || !csvText.trim()) return;
    if (!categories || categories.length === 0) {
      setError("No active categories found in the database. Ask an admin to create categories first.");
      return;
    }
    setImporting(true);
    setError(null);
    try {
      const lines = csvText.trim().split("\n");
      const rows = lines.slice(1); // skip header
      const validIds = new Set(categories.map((c) => c.id));
      const defaultCatId = categories[0].id;

      for (const row of rows) {
        const parts = row.split(",").map((s) => s.trim().replace(/^"|"$/g, ""));
        if (parts.length >= 4) {
          const sku = parts[0] || `SKU-${Date.now() % 100000}`;
          const name = parts[1] || "Bulk Imported Product";
          const parsedCat = parts[2] ? Number(parts[2]) : defaultCatId;
          if (!validIds.has(parsedCat)) {
            throw new Error(`Invalid CategoryId "${parts[2]}" for SKU ${sku}. Available IDs: ${Array.from(validIds).join(", ")}`);
          }
          const catId = parsedCat;
          const price = Number(parts[3]) || 999;
          const compareAtPrice = parts[4] ? Number(parts[4]) : undefined;
          const stockQty = parts[5] ? Number(parts[5]) : 10;
          const imageUrl = parts[6] || "";
          const desc = parts[7] || "Imported via bulk CSV upload.";

          const created = await api.createProduct({
            vendorId: store.id,
            categoryId: catId,
            name,
            sku,
            description: desc,
            price,
            compareAtPrice,
            imageUrls: imageUrl ? [imageUrl] : [],
          });
          if (stockQty > 0) {
            await api.setStock(created.id, store.id, stockQty).catch(() => {});
          }
        }
      }

      onImported();
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setImporting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      width="lg"
      title="Bulk Product Import (CSV)"
      description="Upload a CSV file or paste spreadsheet data to batch create multiple catalog items at once."
      footer={
        <>
          <button type="button" onClick={onClose} className="btn btn-secondary">Cancel</button>
          <button form="bulk-form" type="submit" disabled={importing || !csvText.trim()} className="btn btn-primary font-bold">
            {importing ? "Importing Records…" : "Import Products"}
          </button>
        </>
      }
    >
      <form id="bulk-form" onSubmit={processImport} className="space-y-4">
        <div className="flex items-center justify-between p-3 rounded-lg bg-paper border border-line">
          <div>
            <p className="text-xs font-bold text-ink">Need the format template?</p>
            <p className="text-xs text-ink-3">Download pre-configured CSV with headers.</p>
          </div>
          <button
            type="button"
            onClick={downloadSampleTemplate}
            className="btn btn-secondary btn-sm flex items-center gap-1 font-semibold"
          >
            <Download className="w-3.5 h-3.5" /> Sample CSV
          </button>
        </div>

        <div>
          <label className="label">Paste CSV Rows (including header or without)</label>
          <textarea
            rows={6}
            required
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            placeholder="SKU,Name,CategoryId,Price,CompareAtPrice,Stock,ImageUrl,Description"
            className="input font-mono text-xs"
          />
        </div>
        <ActionError message={error} />
      </form>
    </Dialog>
  );
}

type Filter = "ALL" | "PENDING_APPROVAL" | "APPROVED" | "OTHER";

function ProductThumbnail({
  url,
  name,
  className = "w-full h-full",
}: {
  url?: string;
  name: string;
  className?: string;
}) {
  const [error, setError] = useState(false);
  if (!url || error) {
    return (
      <div className={`flex items-center justify-center bg-tile text-ink-4/50 ${className}`}>
        <Package className="w-7 h-7 opacity-50" />
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setError(true)}
      className={`object-contain p-1 ${className}`}
    />
  );
}

function ProductsPage() {
  const { listings, stock, loading, error, reload } = useSeller();
  const params = useSearchParams();
  const [adding, setAdding] = useState(params.get("add") === "1");
  const [bulkOpen, setBulkOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Product | null>(null);
  const [filter, setFilter] = useState<Filter>("ALL");
  const [viewMode, setViewMode] = useState<"card" | "list">("card");
  const [searchQuery, setSearchQuery] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Product | null>(null);

  const handleDelete = async () => {
    if (!confirmDelete) return;
    setBusy(confirmDelete.id);
    setActionError(null);
    try {
      await api.deleteProduct(confirmDelete.id);
      setNotice(`“${confirmDelete.name}” deleted.`);
      setConfirmDelete(null);
      await reload();
    } catch (e) {
      setActionError(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const setStatus = async (p: Product, status: ProductStatus) => {
    setBusy(p.id);
    setActionError(null);
    try {
      await api.setProductStatus(p.id, status);
      await reload();
    } catch (e) {
      setActionError(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const isOther = (s?: ProductStatus) => s === "REJECTED" || s === "INACTIVE" || s === "DRAFT";
  const filteredByStatus = listings.filter((l) =>
    filter === "ALL" ? true : filter === "OTHER" ? isOther(l.status) : l.status === filter
  );
  const shown = filteredByStatus.filter((l) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    return l.name.toLowerCase().includes(q) || (l.sku && l.sku.toLowerCase().includes(q));
  });

  return (
    <>
      <PageHeader
        title="Product Catalog & Management"
        description="Add, edit, and audit your marketplace listings. Add multi-angle photography, manage inventory stock, and track compliance status."
        actions={
          <div className="flex items-center gap-2">
            <button onClick={() => setBulkOpen(true)} className="btn btn-secondary flex items-center gap-1.5 font-semibold">
              <FileSpreadsheet className="w-4 h-4" />
              <span>Bulk CSV Upload</span>
            </button>
            <button onClick={() => setAdding(true)} className="btn btn-primary flex items-center gap-1.5 font-bold">
              <Plus className="w-4 h-4" />
              <span>Add Product</span>
            </button>
          </div>
        }
      />

      {notice && (
        <div className="mb-6 rounded-lg border border-positive/30 bg-positive-tint px-5 py-4" role="status">
          <p className="font-bold text-positive">Catalog Update Successful</p>
          <p className="text-[15px] text-ink-2 mt-0.5">{notice}</p>
        </div>
      )}
      <div className="mb-4">
        <ActionError message={actionError} />
      </div>

      {/* Full-width Status Filter Cards */}
      <Tabs
        value={filter}
        onChange={setFilter}
        items={[
          { id: "ALL", label: "All Products", count: listings.length },
          { id: "PENDING_APPROVAL", label: "Waiting for approval", count: listings.filter((l) => l.status === "PENDING_APPROVAL").length },
          { id: "APPROVED", label: "Live in shop", count: listings.filter((l) => l.status === "APPROVED").length },
          { id: "OTHER", label: "Hidden or rejected", count: listings.filter((l) => isOther(l.status)).length },
        ]}
      />

      {/* Dedicated Toolbar Below Filter Cards */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 bg-white p-3 sm:px-4 rounded-xl border border-line shadow-xs">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-ink">
            {shown.length} {shown.length === 1 ? "Product" : "Products"}
          </span>
          {searchQuery && (
            <span className="text-xs text-ink-3">
              matching &ldquo;<span className="text-ink font-semibold">{searchQuery}</span>&rdquo;
            </span>
          )}
        </div>

        {/* Search & Layout View Toggle */}
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-ink-4" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products or SKU…"
              className="h-9 pl-8 pr-3 text-xs rounded-lg border border-line bg-paper/60 focus:bg-white focus:outline-none focus:border-brand w-52 sm:w-64 transition-colors"
            />
          </div>

          <div className="flex items-center bg-paper p-1 rounded-lg border border-line">
            <button
              type="button"
              onClick={() => setViewMode("card")}
              className={`px-3 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all ${
                viewMode === "card"
                  ? "bg-white text-ink shadow-xs border border-line font-bold"
                  : "text-ink-3 hover:text-ink"
              }`}
              title="Card View"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Cards</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`px-3 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all ${
                viewMode === "list"
                  ? "bg-white text-ink shadow-xs border border-line font-bold"
                  : "text-ink-3 hover:text-ink"
              }`}
              title="List View"
            >
              <List className="w-3.5 h-3.5" />
              <span>List</span>
            </button>
          </div>
        </div>
      </div>

      <LoadState loading={loading} error={error} onRetry={reload}>
        {shown.length === 0 ? (
          <div className="card px-6 py-16 text-center">
            <p className="text-[17px] font-bold">{listings.length === 0 ? "No products yet" : "No products found matching filters"}</p>
            {listings.length === 0 ? (
              <>
                <p className="text-ink-2 mt-1.5">Add your first product to start selling.</p>
                <button onClick={() => setAdding(true)} className="btn btn-primary mt-5">Add product</button>
              </>
            ) : (
              <p className="text-xs text-ink-3 mt-1">Try clearing your search query or switching tabs.</p>
            )}
          </div>
        ) : viewMode === "card" ? (
          /* CARD / GRID VIEW */
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 xl:grid-cols-3">
            {shown.map((l) => {
              const units = stock.get(l.id);
              const hasDiscount = l.compareAtPrice && l.compareAtPrice > l.price;
              const pct = hasDiscount ? discountPercent(l.price, l.compareAtPrice!) : 0;
              return (
                <article key={l.id} className="card overflow-hidden flex flex-col border border-line hover:border-line-strong transition-all bg-white rounded-xl shadow-xs hover:shadow-md">
                  <div className="aspect-[16/9] bg-tile relative overflow-hidden">
                    {hasDiscount && (
                      <span className="absolute top-2.5 left-2.5 z-10 bg-emerald-600 text-white text-[10px] font-black px-2 py-0.5 rounded shadow-xs tracking-wide uppercase">
                        {pct}% OFF
                      </span>
                    )}
                    <ProductThumbnail
                      url={l.imageUrls[0]}
                      name={l.name}
                      className={`w-full h-full ${l.status === "APPROVED" ? "" : "opacity-60"}`}
                    />
                    {l.imageUrls.length > 1 && (
                      <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded text-[11px] font-bold bg-ink/75 text-white backdrop-blur-xs">
                        {l.imageUrls.length} photos
                      </span>
                    )}
                  </div>
                  <div className="p-4.5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        {l.status && <StatusMark tone={PRODUCT_STATUS[l.status].tone}>{PRODUCT_STATUS[l.status].label}</StatusMark>}
                        <span className="font-mono text-[11.5px] text-ink-3 truncate max-w-[140px]">{l.sku}</span>
                      </div>
                      <h3 className="mt-2.5 text-[15.5px] font-bold text-ink line-clamp-2 leading-snug">{l.name}</h3>

                      <dl className="mt-4 grid grid-cols-2 border-t border-line/80 pt-3 num">
                        <div>
                          <dt className="text-[12px] font-medium text-ink-3">Price & Offer</dt>
                          <dd className="font-black mt-0.5 text-ink flex items-baseline gap-1.5 flex-wrap">
                            <span className="text-[16px]">{lkr(l.price)}</span>
                            {hasDiscount && (
                              <>
                                <span className="text-[12px] text-ink-4 line-through font-normal">{lkr(l.compareAtPrice!)}</span>
                                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1 py-0.2 rounded">
                                  {pct}% OFF
                                </span>
                              </>
                            )}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[12px] font-medium text-ink-3">In stock</dt>
                          <dd className={`font-black mt-0.5 text-[15px] ${units !== undefined && units <= 5 ? "text-warning" : "text-ink"}`}>
                            {units !== undefined ? `${units} units` : "— units"}
                          </dd>
                        </div>
                      </dl>

                      {/* Commission & Net Payout Display for Seller */}
                      <div className="mt-3 p-2.5 rounded-lg bg-slate-50 border border-slate-200/80 text-xs">
                        <div className="flex items-center justify-between text-slate-500 font-medium">
                          <span>Platform Fee:</span>
                          <span className="font-bold text-slate-700 num">{l.commissionRate ?? 10}%</span>
                        </div>
                        <div className="flex items-center justify-between mt-1 text-slate-900 font-bold">
                          <span>Your Net / Unit:</span>
                          <span className="text-emerald-700 num">{lkr(l.price * (1 - (l.commissionRate ?? 10) / 100))}</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 pt-3.5 border-t border-line/80 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingItem(l)}
                          title="Edit Product Details & Stock"
                          className="btn btn-sm btn-secondary flex items-center gap-1.5 font-bold text-xs"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        {l.status === "APPROVED" && (
                          <Link
                            href={`/product/${l.id}`}
                            title="View Live in Store"
                            aria-label="View Live in Store"
                            className="w-8 h-8 rounded-lg border border-line bg-white hover:bg-brand-tint hover:text-brand hover:border-brand/40 text-ink-3 flex items-center justify-center transition-all shadow-2xs"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>
                        )}
                        {l.status === "APPROVED" && (
                          <button
                            type="button"
                            onClick={() => setStatus(l, "INACTIVE")}
                            disabled={busy === l.id}
                            title="Hide from Store (Inactive)"
                            aria-label="Hide from Store"
                            className="w-8 h-8 rounded-lg border border-line bg-white hover:bg-amber-50 hover:text-amber-700 hover:border-amber-300 text-ink-3 flex items-center justify-center transition-all shadow-2xs"
                          >
                            <EyeOff className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      {(l.status === "INACTIVE" || l.status === "REJECTED" || l.status === "DRAFT") && (
                        <button
                          type="button"
                          onClick={() => setStatus(l, "PENDING_APPROVAL")}
                          disabled={busy === l.id}
                          className="h-8 px-2.5 rounded-lg border border-positive/30 bg-positive-tint hover:bg-positive hover:text-white text-positive text-xs font-bold flex items-center gap-1.5 transition-all shadow-2xs"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Resubmit</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(l)}
                        disabled={busy === l.id}
                        title="Delete Product"
                        aria-label="Delete Product"
                        className="w-8 h-8 rounded-lg border border-line bg-white hover:bg-critical-tint hover:text-critical hover:border-critical/40 text-ink-3 flex items-center justify-center transition-all shadow-2xs"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          /* TABLE / LIST VIEW */
          <div className="card overflow-hidden bg-white border border-line rounded-xl shadow-xs">
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Product Details</th>
                    <th>SKU Code</th>
                    <th>Price & Offer</th>
                    <th>Admin Commission & Payout</th>
                    <th>Stock Units</th>
                    <th>Approval Status</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((l) => {
                    const units = stock.get(l.id);
                    const hasDiscount = l.compareAtPrice && l.compareAtPrice > l.price;
                    const pct = hasDiscount ? discountPercent(l.price, l.compareAtPrice!) : 0;
                    const comm = l.commissionRate ?? 10;
                    const netPayout = l.price * (1 - comm / 100);
                    return (
                      <tr key={l.id} className="hover:bg-paper/60 transition-colors">
                        <td>
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-lg overflow-hidden shrink-0 border border-line bg-tile">
                              <ProductThumbnail url={l.imageUrls[0]} name={l.name} className="w-full h-full" />
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-ink leading-tight truncate max-w-[260px] sm:max-w-[340px]">{l.name}</p>
                              <p className="text-[11.5px] text-ink-4 mt-0.5">
                                {l.imageUrls.length} {l.imageUrls.length === 1 ? "photo" : "photos"}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="font-mono text-xs text-ink-2 font-medium">{l.sku || "—"}</td>
                        <td>
                          <div className="flex items-baseline gap-1.5 flex-wrap">
                            <span className="font-black text-ink">{lkr(l.price)}</span>
                            {hasDiscount && (
                              <>
                                <span className="text-[11.5px] text-ink-4 line-through font-normal">{lkr(l.compareAtPrice!)}</span>
                                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1 py-0.2 rounded">
                                  {pct}% OFF
                                </span>
                              </>
                            )}
                          </div>
                        </td>
                        <td>
                          <p className="font-bold text-slate-700 text-xs num">{comm}% Fee</p>
                          <p className="text-xs font-bold text-emerald-700 num mt-0.5">
                            Net: {lkr(netPayout)}
                          </p>
                        </td>
                        <td>
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11.5px] font-bold ${
                              units === undefined || units === 0
                                ? "bg-critical-tint text-critical"
                                : units <= 5
                                ? "bg-warning-tint text-warning"
                                : "bg-positive-tint text-positive"
                            }`}
                          >
                            {units !== undefined ? `${units} in stock` : "0 in stock"}
                          </span>
                        </td>
                        <td>
                          {l.status && <StatusMark tone={PRODUCT_STATUS[l.status].tone}>{PRODUCT_STATUS[l.status].label}</StatusMark>}
                        </td>
                        <td className="text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setEditingItem(l)}
                              title="Edit Product & Stock"
                              aria-label="Edit Product"
                              className="w-8 h-8 rounded-lg border border-line-strong bg-white hover:bg-paper hover:text-brand hover:border-brand/40 text-ink-2 shadow-2xs flex items-center justify-center transition-all"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            {l.status === "APPROVED" && (
                              <Link
                                href={`/product/${l.id}`}
                                title="View Live in Store"
                                aria-label="View in Store"
                                className="w-8 h-8 rounded-lg border border-line-strong bg-white hover:bg-brand-tint hover:text-brand hover:border-brand/40 text-ink-2 shadow-2xs flex items-center justify-center transition-all"
                              >
                                <Eye className="w-4 h-4" />
                              </Link>
                            )}
                            {l.status === "APPROVED" && (
                              <button
                                type="button"
                                onClick={() => setStatus(l, "INACTIVE")}
                                disabled={busy === l.id}
                                title="Hide from Store"
                                aria-label="Hide Product"
                                className="w-8 h-8 rounded-lg border border-line-strong bg-white hover:bg-amber-50 hover:text-amber-700 hover:border-amber-300 text-ink-3 shadow-2xs flex items-center justify-center transition-all disabled:opacity-50"
                              >
                                <EyeOff className="w-4 h-4" />
                              </button>
                            )}
                            {(l.status === "INACTIVE" || l.status === "REJECTED" || l.status === "DRAFT") && (
                              <button
                                type="button"
                                onClick={() => setStatus(l, "PENDING_APPROVAL")}
                                disabled={busy === l.id}
                                title="Resubmit for Approval"
                                aria-label="Resubmit for Approval"
                                className="h-8 px-2.5 rounded-lg border border-positive/30 bg-positive-tint hover:bg-positive hover:text-white text-positive text-xs font-bold shadow-2xs flex items-center gap-1.5 transition-all disabled:opacity-50"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Resubmit</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setConfirmDelete(l)}
                              disabled={busy === l.id}
                              title="Delete Product"
                              aria-label="Delete Product"
                              className="w-8 h-8 rounded-lg border border-line-strong bg-white hover:bg-critical-tint hover:text-critical hover:border-critical/40 text-ink-3 shadow-2xs flex items-center justify-center transition-all disabled:opacity-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </LoadState>

      <AddProductDialog
        open={adding}
        onClose={() => setAdding(false)}
        onSaved={(p) => {
          setFilter("ALL");
          setNotice(`“${p.name}” is waiting for admin approval. Once approved, it appears in the shop for every shopper.`);
        }}
      />

      <BulkUploadDialog
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        onImported={() => {
          reload();
          setNotice("Bulk product rows successfully imported into your store catalog.");
        }}
      />

      <EditProductDialog
        product={editingItem}
        currentStock={editingItem ? (stock.get(editingItem.id) ?? 0) : 0}
        onClose={() => setEditingItem(null)}
        onSaved={() => {
          reload();
          setNotice(`Inventory stock updated successfully.`);
        }}
      />

      {confirmDelete && (
        <Dialog open={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="Delete Product">
          <div className="space-y-4">
            <p className="text-sm text-ink-2">
              Are you sure you want to permanently delete{" "}
              <strong className="text-ink">{confirmDelete.name}</strong>? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setConfirmDelete(null)} className="btn btn-secondary text-xs">
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={busy === confirmDelete.id}
                className="btn btn-danger text-xs"
              >
                {busy === confirmDelete.id ? "Deleting…" : "Delete Product"}
              </button>
            </div>
          </div>
        </Dialog>
      )}
    </>
  );
}

export default function SellerProductsPage() {
  return (
    <Suspense>
      <ProductsPage />
    </Suspense>
  );
}
