"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Check, RotateCcw, ShieldCheck, Star, Truck } from "lucide-react";
import { useStore } from "@/lib/store-context";
import { discountPercent, lkr } from "@/lib/format";
import { ProductCard } from "@/components/store/ProductCard";
import { QuantityStepper } from "@/components/store/CartDrawer";

export default function ProductPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { products, loading, addToCart, openCart } = useStore();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState(0);

  const product = products.find((p) => String(p.id) === id);

  if (loading) {
    return (
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 pt-14 grid gap-10 lg:grid-cols-[1.15fr_1fr]" aria-busy="true">
        <div className="card aspect-[4/3] animate-pulse" />
        <div className="space-y-4">
          <div className="h-10 card animate-pulse" />
          <div className="h-40 card animate-pulse" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-24 text-center">
        <h1 className="t-page">This product isn&rsquo;t in the shop</h1>
        <p className="t-lead mt-3">It may be waiting for approval, or the seller may have hidden it.</p>
        <Link href="/" className="btn btn-dark btn-lg mt-6">Browse all products</Link>
      </div>
    );
  }

  const off = discountPercent(product.price, product.compareAtPrice);
  const fromStore = products.filter((p) => p.vendorId === product.vendorId && p.id !== product.id).slice(0, 4);

  const add = () => {
    addToCart(product, qty);
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
  };

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 pt-6">
      <nav className="text-[14px] text-ink-3 mb-6" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink font-medium">Home</Link>
        <span className="mx-2">/</span>
        <Link href={`/?category=${product.categoryId}`} className="hover:text-ink font-medium">{product.categoryName}</Link>
      </nav>

      <div className="grid gap-8 lg:gap-14 lg:grid-cols-[1.15fr_1fr]">
        <div className="flex flex-col gap-3">
          {/* Main Hero Image */}
          <div className="bg-tile rounded-xl overflow-hidden aspect-[4/3] lg:aspect-auto lg:min-h-[520px] relative border border-line">
            {product.imageUrls && product.imageUrls[selectedIdx] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={product.imageUrls[selectedIdx]}
                alt={product.name}
                className="absolute inset-0 w-full h-full object-cover transition-opacity duration-300"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center font-display text-4xl text-ink-3">
                {product.name.charAt(0)}
              </div>
            )}
          </div>

          {/* Thumbnail Gallery Row */}
          {product.imageUrls && product.imageUrls.length > 1 && (
            <div className="flex items-center gap-3 overflow-x-auto pb-1 pt-1">
              {product.imageUrls.map((url, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  className={`relative w-20 h-20 rounded-lg overflow-hidden border bg-tile shrink-0 transition-all ${idx === selectedIdx
                      ? "ring-2 ring-brand border-brand scale-102"
                      : "border-line opacity-75 hover:opacity-100 hover:border-line-strong"
                    }`}
                  aria-label={`View image ${idx + 1}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:py-2">
          <Link href={`/?store=${product.vendorId}`} className="text-[15px] text-brand hover:text-brand-ink font-bold">
            Sold by {product.vendorName}
          </Link>
          <h1 className="mt-2 font-display text-[30px] sm:text-[40px] font-extrabold leading-[1.05] tracking-[-0.035em]">{product.name}</h1>

          {product.rating !== undefined && (
            <div className="mt-3 flex items-center gap-2 text-ink-3">
              <span className="flex items-center gap-1 text-ink font-bold">
                <Star className="w-4 h-4 fill-ink" />
                {product.rating.toFixed(1)}
              </span>
              {product.reviewsCount ? <span className="num">· {product.reviewsCount.toLocaleString("en-US")} reviews</span> : null}
            </div>
          )}

          <div className="mt-6 pt-6 border-t border-line num">
            <div className="flex items-baseline gap-3 flex-wrap">
              <span className="text-[36px] font-bold tracking-[-0.02em]">{lkr(product.price)}</span>
              {off > 0 && (
                <>
                  <span className="text-[18px] text-ink-4 line-through">M.R.P: {lkr(product.compareAtPrice!)}</span>
                  <span className="text-[14px] font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                    {off}% OFF
                  </span>
                </>
              )}
            </div>
            <p className="t-meta mt-1">Inclusive of all taxes</p>
          </div>

          <p className="mt-6 text-[16px] text-ink-2 leading-relaxed">{product.description}</p>

          <div className="mt-6 flex items-center gap-3">
            <QuantityStepper value={qty} onChange={(n) => setQty(Math.max(1, n))} />
            {product.stock !== undefined && product.stock <= 10 && <span className="text-[14px] font-bold text-warning">Only {product.stock} left</span>}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <button onClick={add} className={`btn btn-lg ${added ? "bg-positive text-white" : "btn-secondary"}`}>
              {added ? (
                <>
                  <Check className="w-4 h-4" /> Added to bag
                </>
              ) : (
                "Add to bag"
              )}
            </button>
            <button
              onClick={() => {
                addToCart(product, qty);
                router.push("/checkout");
              }}
              className="btn btn-lg btn-primary"
            >
              Buy now
            </button>
          </div>
          {added && (
            <button onClick={openCart} className="mt-3 link">View bag</button>
          )}

          <ul className="mt-7 card divide-y divide-line">
            <li className="flex gap-3 px-4 py-3.5">
              <Truck className="w-5 h-5 text-ink-2 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Free delivery over Rs. 1,999</p>
                <p className="t-meta">Shipped by {product.vendorName} as its own package.</p>
              </div>
            </li>
            <li className="flex gap-3 px-4 py-3.5">
              <ShieldCheck className="w-5 h-5 text-ink-2 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Payment held until delivery</p>
                <p className="t-meta">{product.vendorName} is paid only after your package arrives.</p>
              </div>
            </li>
            <li className="flex gap-3 px-4 py-3.5">
              <RotateCcw className="w-5 h-5 text-ink-2 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Something wrong?</p>
                <p className="t-meta">Report damaged or incorrect items from your orders page.</p>
              </div>
            </li>
          </ul>

          <dl className="mt-7 border-t border-line font-mono text-[13.5px]">
            <div className="grid grid-cols-[110px_1fr] py-2.5 border-b border-line">
              <dt className="text-ink-3">SKU</dt>
              <dd>{product.sku}</dd>
            </div>
            <div className="grid grid-cols-[110px_1fr] py-2.5 border-b border-line">
              <dt className="text-ink-3">Category</dt>
              <dd>{product.categoryName}</dd>
            </div>
          </dl>
        </div>
      </div>

      {fromStore.length > 0 && (
        <section className="mt-16 pt-10 border-t border-line">
          <div className="flex items-baseline justify-between mb-6">
            <h2 className="t-section">More from {product.vendorName}</h2>
            <Link href={`/?store=${product.vendorId}`} className="link">See all</Link>
          </div>
          <div className="grid gap-4 grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-4">
            {fromStore.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
