"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, LayoutGrid, List, RotateCw, SlidersHorizontal, X } from "lucide-react";
import { useStore } from "@/lib/store-context";
import { FeatureCard, ProductCard, ProductRow } from "@/components/store/ProductCard";
import { HeroDealsBanner } from "@/components/store/HeroDealsBanner";
import type { CmsBanner } from "@/lib/cms";

const PRICE_BANDS = [
  { id: "u2k", label: "Under Rs. 2,000", min: 0, max: 2000 },
  { id: "2-10k", label: "Rs. 2,000 – Rs. 10,000", min: 2000, max: 10000 },
  { id: "10-50k", label: "Rs. 10,000 – Rs. 50,000", min: 10000, max: 50000 },
  { id: "50k", label: "Over Rs. 50,000", min: 50000, max: Infinity },
];

const SORTS = [
  { id: "newest", label: "Newest" },
  { id: "price_asc", label: "Price: low to high" },
  { id: "price_desc", label: "Price: high to low" },
  { id: "discount", label: "Biggest discount" },
];

interface Filters {
  stores: number[];
  band: string | null;
}

const EMPTY: Filters = { stores: [], band: null };

const initials = (name: string) =>
  name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("");

function Catalog() {
  const router = useRouter();
  const { products, categories, stores, loading, loadError, reload } = useStore();
  const [cmsBanners, setCmsBanners] = useState<CmsBanner[]>([]);
  const [bannerIdx, setBannerIdx] = useState(0);

  useEffect(() => {
    fetch("/api/cms", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        const list: CmsBanner[] = Array.isArray(j?.data?.banners) ? j.data.banners : [];
        setCmsBanners(list.filter((b) => b.active));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (cmsBanners.length <= 1) return;
    const t = setInterval(() => setBannerIdx((i) => (i + 1) % cmsBanners.length), 5000);
    return () => clearInterval(t);
  }, [cmsBanners.length]);
  const params = useSearchParams();
  const q = params.get("q")?.trim() ?? "";
  const categoryId = params.get("category");
  const storeId = params.get("store");

  const [filters, setFilters] = useState<Filters>(EMPTY);
  const [sort, setSort] = useState("newest");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [showFilters, setShowFilters] = useState(false);

  const scoped = useMemo(
    () =>
      products.filter((p) => {
        if (categoryId && String(p.categoryId) !== categoryId) return false;
        if (storeId && String(p.vendorId) !== storeId) return false;
        if (q && !`${p.name} ${p.vendorName ?? ""} ${p.description}`.toLowerCase().includes(q.toLowerCase())) return false;
        return true;
      }),
    [products, categoryId, storeId, q]
  );

  const results = useMemo(() => {
    const band = PRICE_BANDS.find((b) => b.id === filters.band);
    const list = scoped.filter(
      (p) => (filters.stores.length === 0 || filters.stores.includes(p.vendorId)) && (!band || (p.price >= band.min && p.price < band.max))
    );
    const off = (p: (typeof list)[number]) => (p.compareAtPrice ? (p.compareAtPrice - p.price) / p.compareAtPrice : 0);
    return [...list].sort((a, b) =>
      sort === "price_asc" ? a.price - b.price : sort === "price_desc" ? b.price - a.price : sort === "discount" ? off(b) - off(a) : b.id - a.id
    );
  }, [scoped, filters, sort]);

  const isBrowsing = !q && !categoryId && !storeId;
  const category = categories.find((c) => String(c.id) === categoryId);
  const store = stores.find((s) => String(s.id) === storeId);
  const title = q ? `Results for “${q}”` : store ? store.storeName : category ? category.name : "All products";
  const activeCount = filters.stores.length + (filters.band ? 1 : 0) + (categoryId ? 1 : 0);
  const storesInScope = stores.filter((s) => scoped.some((p) => p.vendorId === s.id));
  const newest = useMemo(() => [...products].sort((a, b) => b.id - a.id).slice(0, 5), [products]);

  const clearAll = () => {
    setFilters(EMPTY);
    if (categoryId) {
      router.push(storeId ? `/?store=${storeId}` : q ? `/?q=${encodeURIComponent(q)}` : "/");
    }
  };

  if (loadError) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center">
        <h1 className="t-page">The shop couldn&rsquo;t load</h1>
        <p className="t-lead mt-3">{loadError}</p>
        <button onClick={reload} className="btn btn-dark btn-lg mt-6">
          <RotateCw className="w-4 h-4" /> Try again
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6">
      {isBrowsing && (
        <>
          <section className="pt-6 pb-2" aria-label="Top Seller Offers & Deals">
            <HeroDealsBanner products={products} />
          </section>

          {cmsBanners.length > 0 && (
            <section className="py-4" aria-label="Featured Storefront Banners">
              <div className="relative w-full h-[210px] sm:h-[290px] lg:h-[360px] rounded-2xl overflow-hidden border border-line bg-white shadow-xs">
                {cmsBanners.map((b, idx) => {
                  const hasOverlayText = Boolean(b.title?.trim() || b.subtitle?.trim() || b.tag?.trim());
                  return (
                    <Link
                      key={b.id}
                      href={b.targetUrl || "/"}
                      className={`group absolute inset-0 block transition-opacity duration-500 ${
                        idx === bannerIdx ? "opacity-100 z-10" : "opacity-0 pointer-events-none z-0"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={b.imageUrl}
                        alt={b.title || "Storefront banner"}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      {hasOverlayText && (
                        <div className="absolute inset-0 bg-gradient-to-t from-ink/75 via-ink/20 to-transparent p-6 sm:p-8 flex flex-col justify-end text-white">
                          {b.tag?.trim() && (
                            <span className="self-start text-[10.5px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded bg-brand text-white mb-2">
                              {b.tag}
                            </span>
                          )}
                          {b.title?.trim() && (
                            <h3 className="text-lg sm:text-2xl font-bold leading-snug">{b.title}</h3>
                          )}
                          {b.subtitle?.trim() && (
                            <p className="text-xs sm:text-sm text-white/90 line-clamp-1 mt-1">{b.subtitle}</p>
                          )}
                        </div>
                      )}
                    </Link>
                  );
                })}
                {cmsBanners.length > 1 && (
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-ink/45 backdrop-blur-xs">
                    {cmsBanners.map((b, idx) => (
                      <button
                        key={b.id}
                        type="button"
                        aria-label={`Banner ${idx + 1}`}
                        onClick={() => setBannerIdx(idx)}
                        className={`h-1.5 rounded-full transition-all ${
                          idx === bannerIdx ? "w-5 bg-white" : "w-1.5 bg-white/55"
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}

          {newest.length >= 5 && (
            <section className="py-12" aria-labelledby="new-h">
              <h2 id="new-h" className="t-section mb-6">Just added</h2>
              <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
                <div className="sm:col-span-2 lg:row-span-2">
                  <FeatureCard product={newest[0]} note={`New from ${newest[0].vendorName}`} />
                </div>
                {newest.slice(1).map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            </section>
          )}

          {stores.length > 0 && (
            <section className="pb-12" aria-labelledby="stores-h">
              <h2 id="stores-h" className="t-section mb-6">Shop by store</h2>
              <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-5">
                {stores.map((s) => {
                  const count = products.filter((p) => p.vendorId === s.id).length;
                  return (
                    <Link key={s.id} href={`/?store=${s.id}`} className="group card p-5 hover:border-ink transition-colors">
                      <div className="w-11 h-11 rounded-md bg-ink text-white flex items-center justify-center font-display font-bold text-[15px]">{initials(s.storeName)}</div>
                      <p className="mt-3 text-[16px] font-bold">{s.storeName}</p>
                      <p className="text-[14px] text-ink-3 mt-0.5 line-clamp-2">{s.description}</p>
                      <p className="mt-3 text-[14px] font-semibold text-brand flex items-center gap-1">
                        <span className="num">{count}</span> {count === 1 ? "product" : "products"}
                        <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                      </p>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}

      <section className={isBrowsing ? "pt-12 border-t border-line" : "pt-8"} aria-labelledby="catalog-h">
        {!isBrowsing && (
          <nav className="text-[14px] text-ink-3 mb-3" aria-label="Breadcrumb">
            <Link href="/" className="hover:text-ink font-medium">Home</Link>
            <span className="mx-2">/</span>
            <span className="text-ink-2 font-medium">{title}</span>
          </nav>
        )}
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <h2 id="catalog-h" className={isBrowsing ? "t-section" : "t-page"}>{title}</h2>
            {store && <p className="t-lead mt-2 max-w-[60ch]">{store.description}</p>}
            <p className="t-meta mt-1.5 num">
              {results.length} {results.length === 1 ? "product" : "products"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setShowFilters((s) => !s)} className="btn btn-secondary lg:hidden">
              <SlidersHorizontal className="w-4 h-4" />
              Filters{activeCount > 0 && <span className="num">({activeCount})</span>}
            </button>
            <label className="sr-only" htmlFor="sort">Sort by</label>
            <select id="sort" value={sort} onChange={(e) => setSort(e.target.value)} className="input w-auto font-semibold">
              {SORTS.map((s) => (
                <option key={s.id} value={s.id}>Sort: {s.label}</option>
              ))}
            </select>
            <div className="hidden sm:flex border border-line-strong rounded-md p-0.5 bg-white">
              {(["grid", "list"] as const).map((v) => (
                <button
                  key={v}
                  onClick={() => setView(v)}
                  aria-label={v === "grid" ? "Grid view" : "List view"}
                  aria-pressed={view === v}
                  className={`w-9 h-9 rounded flex items-center justify-center ${view === v ? "bg-ink text-white" : "text-ink-3 hover:text-ink"}`}
                >
                  {v === "grid" ? <LayoutGrid className="w-4 h-4" /> : <List className="w-4 h-4" />}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
          <aside className={`${showFilters ? "block" : "hidden"} lg:block`}>
            <div className="lg:sticky lg:top-[130px] space-y-6">
              <div className="flex items-center justify-between">
                <span className="text-[15px] font-bold">Filters</span>
                {activeCount > 0 && (
                  <button onClick={clearAll} className="text-[14px] font-semibold text-brand hover:text-brand-ink">Clear all</button>
                )}
              </div>

              {/* Department / Category Selection on the Side */}
              <fieldset>
                <div className="flex items-center justify-between mb-2.5">
                  <legend className="text-[14px] font-bold text-ink">Departments</legend>
                  {categoryId && (
                    <Link
                      href={storeId ? `/?store=${storeId}` : q ? `/?q=${encodeURIComponent(q)}` : "/"}
                      className="text-[12px] font-semibold text-brand hover:text-brand-ink"
                    >
                      Reset
                    </Link>
                  )}
                </div>
                <div className="space-y-1">
                  <Link
                    href={storeId ? `/?store=${storeId}` : q ? `/?q=${encodeURIComponent(q)}` : "/"}
                    className={`flex items-center justify-between px-3 py-2 rounded-lg text-[14px] transition-colors ${
                      !categoryId
                        ? "bg-ink text-white font-semibold shadow-sm"
                        : "text-ink-2 font-medium hover:bg-paper hover:text-ink"
                    }`}
                  >
                    <span>All departments</span>
                    <span className={`num text-[12px] ${!categoryId ? "text-white/80 font-semibold" : "text-ink-4"}`}>
                      {products.filter((p) => !storeId || p.vendorId === Number(storeId)).length}
                    </span>
                  </Link>

                  {categories.map((c) => {
                    const isSelected = categoryId === String(c.id);
                    const count = products.filter(
                      (p) => p.categoryId === c.id && (!storeId || p.vendorId === Number(storeId))
                    ).length;
                    return (
                      <Link
                        key={c.id}
                        href={
                          storeId
                            ? `/?category=${c.id}&store=${storeId}`
                            : q
                            ? `/?category=${c.id}&q=${encodeURIComponent(q)}`
                            : `/?category=${c.id}`
                        }
                        className={`flex items-center justify-between px-3 py-2 rounded-lg text-[14px] transition-colors ${
                          isSelected
                            ? "bg-ink text-white font-semibold shadow-sm"
                            : "text-ink-2 font-medium hover:bg-paper hover:text-ink"
                        }`}
                      >
                        <span className="truncate pr-2">{c.name}</span>
                        <span className={`num text-[12px] ${isSelected ? "text-white/80 font-semibold" : "text-ink-4"}`}>
                          {count}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </fieldset>

              {!storeId && storesInScope.length > 1 && (
                <fieldset className="pt-5 border-t border-line">
                  <legend className="text-[14px] font-bold mb-3">Store</legend>
                  <div className="space-y-2.5">
                    {storesInScope.map((s) => (
                      <label key={s.id} className="flex items-center gap-2.5 text-[15px] text-ink-2 cursor-pointer hover:text-ink">
                        <input
                          type="checkbox"
                          checked={filters.stores.includes(s.id)}
                          onChange={() =>
                            setFilters({ ...filters, stores: filters.stores.includes(s.id) ? filters.stores.filter((x) => x !== s.id) : [...filters.stores, s.id] })
                          }
                          className="w-4 h-4 accent-brand"
                        />
                        <span className="flex-1">{s.storeName}</span>
                        <span className="num text-[13px] text-ink-4">{scoped.filter((p) => p.vendorId === s.id).length}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
              <fieldset className="pt-5 border-t border-line">
                <legend className="text-[14px] font-bold mb-3">Price</legend>
                <div className="space-y-2.5">
                  {PRICE_BANDS.map((band) => (
                    <label key={band.id} className="flex items-center gap-2.5 text-[15px] text-ink-2 cursor-pointer hover:text-ink">
                      <input type="radio" name="price" checked={filters.band === band.id} onChange={() => setFilters({ ...filters, band: band.id })} className="w-4 h-4 accent-brand" />
                      {band.label}
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
          </aside>

          <div>
            {activeCount > 0 && (
              <div className="flex flex-wrap gap-2 mb-5">
                {category && (
                  <Link
                    href={storeId ? `/?store=${storeId}` : q ? `/?q=${encodeURIComponent(q)}` : "/"}
                    className="btn btn-sm btn-secondary"
                  >
                    <span>{category.name}</span>
                    <X className="w-3.5 h-3.5 text-ink-3" />
                  </Link>
                )}
                {filters.stores.map((id) => (
                  <button key={id} onClick={() => setFilters({ ...filters, stores: filters.stores.filter((x) => x !== id) })} className="btn btn-sm btn-secondary">
                    {stores.find((s) => s.id === id)?.storeName} <X className="w-3.5 h-3.5 text-ink-3" />
                  </button>
                ))}
                {filters.band && (
                  <button onClick={() => setFilters({ ...filters, band: null })} className="btn btn-sm btn-secondary">
                    {PRICE_BANDS.find((b) => b.id === filters.band)?.label} <X className="w-3.5 h-3.5 text-ink-3" />
                  </button>
                )}
              </div>
            )}

            {loading ? (
              <div className="grid gap-4 grid-cols-1 min-[480px]:grid-cols-2 xl:grid-cols-3" aria-busy="true">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="card h-[340px] animate-pulse" />
                ))}
              </div>
            ) : results.length === 0 ? (
              <div className="card px-6 py-16 text-center">
                <p className="text-[18px] font-bold">{products.length === 0 ? "The shop is empty" : "No products match"}</p>
                <p className="text-ink-2 mt-1.5">
                  {products.length === 0 ? "Products appear here once sellers add them and the admin approves them." : "Remove a filter or try a broader search."}
                </p>
                {products.length > 0 && (
                  <div className="flex justify-center gap-2 mt-5">
                    {activeCount > 0 && <button onClick={() => setFilters(EMPTY)} className="btn btn-secondary">Clear filters</button>}
                    <Link href="/" className="btn btn-dark">Browse all products</Link>
                  </div>
                )}
              </div>
            ) : view === "grid" ? (
              <div className="grid gap-4 grid-cols-1 min-[480px]:grid-cols-2 xl:grid-cols-3">
                {results.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {results.map((p) => (
                  <ProductRow key={p.id} product={p} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense>
      <Catalog />
    </Suspense>
  );
}
