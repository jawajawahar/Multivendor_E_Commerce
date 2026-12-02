"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Package, Search, ShieldCheck, Star, Store } from "lucide-react";
import { useStore } from "@/lib/store-context";
import { ProductCard } from "@/components/store/ProductCard";

type SortKey = "featured" | "price-asc" | "price-desc" | "rating";

export default function SellerStorefrontPage() {
  const { vendorId } = useParams<{ vendorId: string }>();
  const { products, stores, categories, loading } = useStore();
  const [selectedCategory, setSelectedCategory] = useState<number | "all">("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortKey>("featured");

  const store = stores.find((v) => String(v.id) === vendorId);
  const storeProducts = useMemo(
    () => products.filter((p) => String(p.vendorId) === vendorId),
    [products, vendorId]
  );

  const storeCategories = useMemo(() => {
    const ids = new Set(storeProducts.map((p) => p.categoryId));
    return categories.filter((c) => ids.has(c.id));
  }, [storeProducts, categories]);

  const avgRating = useMemo(() => {
    const rated = storeProducts.filter((p) => typeof p.rating === "number" && p.rating > 0);
    if (rated.length === 0) return null;
    const sum = rated.reduce((s, p) => s + (p.rating ?? 0), 0);
    return sum / rated.length;
  }, [storeProducts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = storeProducts.filter((p) => {
      if (selectedCategory !== "all" && p.categoryId !== selectedCategory) return false;
      if (q && !p.name.toLowerCase().includes(q) && !(p.description ?? "").toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    if (sort === "price-asc") return [...list].sort((a, b) => a.price - b.price);
    if (sort === "price-desc") return [...list].sort((a, b) => b.price - a.price);
    if (sort === "rating") return [...list].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    return list;
  }, [storeProducts, selectedCategory, search, sort]);

  if (loading) {
    return (
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="card h-40 bg-tile/60" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="card h-80 bg-tile/60" />
          ))}
        </div>
      </div>
    );
  }

  if (!store) {
    return (
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-24 text-center">
        <div className="w-12 h-12 rounded-full bg-paper border border-line flex items-center justify-center mx-auto text-ink-3">
          <Store className="w-5 h-5" />
        </div>
        <h1 className="t-page mt-4">Store not found</h1>
        <p className="t-lead mt-2">This seller storefront may be inactive or unavailable.</p>
        <Link href="/" className="btn btn-dark mt-6 inline-flex">
          <ArrowLeft className="w-4 h-4" />
          Back to marketplace
        </Link>
      </div>
    );
  }

  const initials = store.storeName
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join("");

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-8 pb-16">
      <nav className="text-[14px] text-ink-3 mb-6" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink font-medium">Home</Link>
        <span className="mx-2">/</span>
        <span className="text-ink font-medium">{store.storeName}</span>
      </nav>

      {/* Storefront Header */}
      <section className="card p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-start gap-4 sm:gap-5 min-w-0">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-paper border border-line flex items-center justify-center font-display text-2xl font-extrabold text-brand shrink-0">
            {initials || "S"}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-display text-[26px] sm:text-[32px] font-extrabold tracking-[-0.025em] text-ink leading-tight">
                {store.storeName}
              </h1>
              {store.platformOwned && (
                <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Official Store
                </span>
              )}
              {store.kycStatus === "APPROVED" && (
                <span className="inline-flex items-center gap-1 text-[12px] font-medium text-ink-2 bg-paper border border-line px-2 py-0.5 rounded">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  Verified Seller
                </span>
              )}
            </div>
            {store.description && (
              <p className="text-[14px] text-ink-2 mt-2 max-w-2xl leading-relaxed">
                {store.description}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-6 sm:gap-8 pt-4 lg:pt-0 border-t lg:border-t-0 border-line shrink-0 num">
          <div>
            <p className="text-[12px] uppercase tracking-wider text-ink-3 font-semibold">Products</p>
            <p className="text-[22px] font-bold text-ink mt-0.5 flex items-center gap-1.5">
              <Package className="w-4 h-4 text-ink-3" />
              {storeProducts.length}
            </p>
          </div>
          <div>
            <p className="text-[12px] uppercase tracking-wider text-ink-3 font-semibold">Categories</p>
            <p className="text-[22px] font-bold text-ink mt-0.5">{storeCategories.length}</p>
          </div>
          {avgRating !== null && (
            <div>
              <p className="text-[12px] uppercase tracking-wider text-ink-3 font-semibold">Rating</p>
              <p className="text-[22px] font-bold text-ink mt-0.5 flex items-center gap-1">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                {avgRating.toFixed(1)}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Filter & Search Bar */}
      <div className="mt-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium border transition-colors shrink-0 ${
              selectedCategory === "all"
                ? "bg-ink text-white border-ink"
                : "bg-white text-ink-2 border-line hover:border-line-strong"
            }`}
          >
            All ({storeProducts.length})
          </button>
          {storeCategories.map((c) => {
            const count = storeProducts.filter((p) => p.categoryId === c.id).length;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCategory(c.id)}
                className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium border transition-colors shrink-0 ${
                  selectedCategory === c.id
                    ? "bg-ink text-white border-ink"
                    : "bg-white text-ink-2 border-line hover:border-line-strong"
                }`}
              >
                {c.name} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-ink-3 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search in this store…"
              className="input h-9 pl-9 text-[13px] w-48 sm:w-56"
            />
          </div>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            aria-label="Sort products"
            className="input h-9 text-[13px] w-auto pr-8"
          >
            <option value="featured">Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="rating">Top Rated</option>
          </select>
        </div>
      </div>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <div className="card p-12 text-center mt-8">
          <p className="text-[15px] font-medium text-ink">No matching products in this store.</p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory("all");
              setSearch("");
            }}
            className="btn btn-secondary btn-sm mt-4"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-6">
          {filtered.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
