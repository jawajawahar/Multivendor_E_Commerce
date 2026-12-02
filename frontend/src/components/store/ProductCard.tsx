"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Heart, Plus, Star } from "lucide-react";
import { Product } from "@/lib/types";
import { discountPercent, lkr } from "@/lib/format";
import { useStore } from "@/lib/store-context";

function useAdd(product: Product) {
  const { addToCart } = useStore();
  const [added, setAdded] = useState(false);
  const add = () => {
    addToCart(product, 1);
    setAdded(true);
    setTimeout(() => setAdded(false), 1400);
  };
  return { added, add };
}

function Price({ product, large }: { product: Product; large?: boolean }) {
  const off = discountPercent(product.price, product.compareAtPrice);
  const hasMrp = Boolean(product.compareAtPrice && product.compareAtPrice > product.price);

  return (
    <div className="num">
      <div className="flex items-baseline gap-2 flex-wrap">
        <span className={`font-bold text-ink tracking-[-0.01em] ${large ? "text-[26px]" : "text-[19px]"}`}>{lkr(product.price)}</span>
        {hasMrp && (
          <span className="text-[13px] text-ink-4 line-through">
            M.R.P: {lkr(product.compareAtPrice!)}
          </span>
        )}
        {off > 0 && (
          <span className="text-[12px] font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded tracking-tight">
            {off}% OFF
          </span>
        )}
      </div>
      {product.rating !== undefined && (
        <div className="flex items-center gap-1 text-[13px] text-ink-3 mt-1">
          <Star className="w-3.5 h-3.5 fill-ink text-ink" />
          <span className="text-ink font-semibold">{product.rating.toFixed(1)}</span>
          {product.reviewsCount ? <span>· {product.reviewsCount.toLocaleString("en-US")} reviews</span> : null}
        </div>
      )}
    </div>
  );
}

function AddButton({ added, onAdd, name, disabled }: { added: boolean; onAdd: () => void; name: string; disabled?: boolean }) {
  if (disabled) {
    return (
      <span className="text-[11px] font-semibold text-ink-3 bg-paper border border-line px-2 py-1 rounded shrink-0">
        Out of stock
      </span>
    );
  }
  return (
    <button
      onClick={onAdd}
      aria-label={added ? `${name} added to bag` : `Add ${name} to bag`}
      className={`btn btn-icon shrink-0 ${added ? "bg-positive text-white" : "btn-dark"}`}
    >
      {added ? <Check className="w-4 h-4" strokeWidth={2.5} /> : <Plus className="w-4 h-4" strokeWidth={2.5} />}
    </button>
  );
}

function WishlistButton({ productId, name, className = "" }: { productId: number; name: string; className?: string }) {
  const { isWishlisted, toggleWishlist } = useStore();
  const saved = isWishlisted(productId);
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleWishlist(productId);
      }}
      aria-label={saved ? `Remove ${name} from saved items` : `Save ${name} to wishlist`}
      aria-pressed={saved}
      className={`w-8 h-8 rounded-full flex items-center justify-center border transition-colors ${
        saved
          ? "bg-rose-50 border-rose-200 text-rose-600"
          : "bg-white/95 border-line text-ink-3 hover:text-rose-600 hover:border-line-strong"
      } ${className}`}
    >
      <Heart className={`w-4 h-4 ${saved ? "fill-rose-600" : ""}`} strokeWidth={1.8} />
    </button>
  );
}

function Image({ product, className }: { product: Product; className: string }) {
  const images = product.imageUrls ?? [];
  const hasMultiple = images.length > 1;
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    setActiveIdx(0);
  }, [product.id, images.length]);

  useEffect(() => {
    if (!hasMultiple || paused) return;
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % images.length);
    }, 3000);
    return () => clearInterval(timer);
  }, [hasMultiple, paused, images.length]);

  if (images.length === 0) {
    return (
      <div className="w-full h-full flex items-center justify-center font-display text-[28px] font-bold text-ink-4">
        {product.name.charAt(0)}
      </div>
    );
  }

  return (
    <div
      className="relative w-full h-full overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {images.map((url, idx) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={`${url}-${idx}`}
          src={url}
          alt={idx === 0 ? product.name : `${product.name} view ${idx + 1}`}
          loading={idx === 0 ? "lazy" : "eager"}
          referrerPolicy="no-referrer"
          className={`absolute inset-0 w-full h-full object-contain p-2 transition-opacity duration-500 ${
            idx === activeIdx ? "opacity-100" : "opacity-0 pointer-events-none"
          } ${className}`}
        />
      ))}

      {hasMultiple && (
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-ink/45 backdrop-blur-xs">
          {images.map((_, idx) => (
            <span
              key={idx}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                idx === activeIdx ? "w-3 bg-white" : "w-1.5 bg-white/55"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/** Standard grid tile: image, store, name, then price row. */
export function ProductCard({ product }: { product: Product }) {
  const { added, add } = useAdd(product);
  const href = `/product/${product.id}`;
  const off = discountPercent(product.price, product.compareAtPrice);

  return (
    <article className="group card overflow-hidden flex flex-col transition-shadow hover:shadow-lift relative">
      <div className="relative aspect-[4/3] bg-tile overflow-hidden">
        <Link href={href} className="block w-full h-full" tabIndex={-1} aria-hidden="true">
          {off > 0 && (
            <span className="absolute top-2.5 left-2.5 z-10 bg-emerald-600 text-white text-[11px] font-extrabold px-2 py-0.5 rounded shadow-sm tracking-wide uppercase">
              {off}% OFF
            </span>
          )}
          <Image product={product} className="w-full h-full object-contain p-2 transition-transform duration-500 group-hover:scale-[1.03]" />
        </Link>
        <WishlistButton productId={product.id} name={product.name} className="absolute top-2.5 right-2.5 z-10" />
      </div>
      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-center gap-1.5 min-w-0">
          <Link href={`/store/${product.vendorId}`} className="text-[13px] font-semibold text-brand hover:underline truncate">
            {product.vendorName}
          </Link>
          {product.isOfficialStore && (
            <span className="shrink-0 text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
              Official
            </span>
          )}
        </div>
        <h3 className="mt-1 t-card line-clamp-2">
          <Link href={href} className="hover:text-brand">{product.name}</Link>
        </h3>
        {product.specs && product.specs.length > 0 && (
          <p className="mt-2 font-mono text-[12px] text-ink-3 truncate">{product.specs.slice(0, 2).join("  ·  ")}</p>
        )}
        <div className="mt-auto pt-4 flex items-end justify-between gap-3">
          <Price product={product} />
          <AddButton added={added} onAdd={add} name={product.name} disabled={product.stock === 0} />
        </div>
      </div>
    </article>
  );
}

/** The large lead tile in a featured grid. */
export function FeatureCard({ product, note }: { product: Product; note: string }) {
  const { added, add } = useAdd(product);
  const href = `/product/${product.id}`;
  const off = discountPercent(product.price, product.compareAtPrice);

  return (
    <article className="group card overflow-hidden flex flex-col h-full relative">
      <div className="relative flex-1 min-h-[280px] bg-tile overflow-hidden">
        <Link href={href} className="block w-full h-full" tabIndex={-1} aria-hidden="true">
          {off > 0 && (
            <span className="absolute top-3.5 left-3.5 z-10 bg-emerald-600 text-white text-[12px] font-extrabold px-2.5 py-1 rounded shadow-sm tracking-wide uppercase">
              {off}% OFF
            </span>
          )}
          <Image product={product} className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.02]" />
        </Link>
        <WishlistButton productId={product.id} name={product.name} className="absolute top-3.5 right-3.5 z-10" />
      </div>
      <div className="p-5 sm:p-6 border-t border-line">
        <p className="eyebrow text-brand">{note}</p>
        <h3 className="mt-2 font-display text-[24px] sm:text-[28px] font-extrabold leading-[1.08] tracking-[-0.03em]">
          <Link href={href} className="hover:text-brand">{product.name}</Link>
        </h3>
        <p className="mt-2 text-[15px] text-ink-2 line-clamp-2">{product.description}</p>
        <div className="mt-5 flex items-end justify-between gap-3">
          <Price product={product} large />
          <AddButton added={added} onAdd={add} name={product.name} disabled={product.stock === 0} />
        </div>
      </div>
    </article>
  );
}

/** Horizontal row used by the list view. */
export function ProductRow({ product }: { product: Product }) {
  const { added, add } = useAdd(product);
  const href = `/product/${product.id}`;
  const off = discountPercent(product.price, product.compareAtPrice);

  return (
    <article className="card p-3 sm:p-4 flex gap-4 sm:gap-6 items-center relative">
      <Link href={href} className="relative w-28 sm:w-44 aspect-[4/3] bg-tile rounded-md overflow-hidden shrink-0" tabIndex={-1} aria-hidden="true">
        {off > 0 && (
          <span className="absolute top-1.5 left-1.5 z-10 bg-emerald-600 text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded shadow-sm tracking-wide uppercase">
            {off}% OFF
          </span>
        )}
        <Image product={product} className="w-full h-full object-cover" />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <Link href={`/store/${product.vendorId}`} className="text-[13px] font-semibold text-brand hover:underline">
            {product.vendorName}
          </Link>
          {product.isOfficialStore && (
            <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
              Official
            </span>
          )}
        </div>
        <h3 className="mt-0.5 t-card line-clamp-2">
          <Link href={href} className="hover:text-brand">{product.name}</Link>
        </h3>
        <p className="mt-1.5 text-[14px] text-ink-3 line-clamp-2 hidden sm:block">{product.description}</p>
      </div>
      <div className="flex flex-col items-end gap-3 shrink-0">
        <Price product={product} />
        {product.stock === 0 ? (
          <span className="text-[12px] font-semibold text-ink-3 bg-paper border border-line px-2.5 py-1 rounded">
            Out of stock
          </span>
        ) : (
          <button onClick={add} className={`btn btn-sm ${added ? "bg-positive text-white" : "btn-dark"}`}>{added ? "Added" : "Add to bag"}</button>
        )}
      </div>
    </article>
  );
}
