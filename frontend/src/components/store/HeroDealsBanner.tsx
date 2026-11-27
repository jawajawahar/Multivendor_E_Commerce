"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, ShoppingBag, Sparkles } from "lucide-react";
import { Product } from "@/lib/types";
import { discountPercent, lkr } from "@/lib/format";
import { useStore } from "@/lib/store-context";

interface HeroDealsBannerProps {
  products: Product[];
}

export function HeroDealsBanner({ products }: HeroDealsBannerProps) {
  const { addToCart } = useStore();
  const [current, setCurrent] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [addedId, setAddedId] = useState<number | null>(null);
  const [touchStart, setTouchStart] = useState<number | null>(null);

  // Filter top offer products across all vendors (highest discount % first)
  const deals = useMemo(() => {
    const discounted = products
      .filter((p) => p.compareAtPrice && p.compareAtPrice > p.price)
      .map((p) => ({
        product: p,
        discount: discountPercent(p.price, p.compareAtPrice),
      }))
      .sort((a, b) => b.discount - a.discount);

    if (discounted.length > 0) {
      return discounted.slice(0, 6).map((d) => d.product);
    }

    return products.slice(0, 5);
  }, [products]);

  // Auto-play timer (slides smoothly every 5.5 seconds)
  useEffect(() => {
    if (deals.length <= 1 || isPaused) return;

    const interval = setInterval(() => {
      setCurrent((prev) => (prev + 1) % deals.length);
    }, 5500);

    return () => clearInterval(interval);
  }, [deals.length, isPaused]);

  if (deals.length === 0) return null;

  const handleAdd = (e: React.MouseEvent, deal: Product) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(deal, 1);
    setAddedId(deal.id);
    setTimeout(() => setAddedId(null), 1500);
  };

  const prevSlide = () => {
    setCurrent((prev) => (prev === 0 ? deals.length - 1 : prev - 1));
  };

  const nextSlide = () => {
    setCurrent((prev) => (prev + 1) % deals.length);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStart(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStart === null) return;
    const diff = touchStart - e.changedTouches[0].clientX;
    if (diff > 50) nextSlide();
    else if (diff < -50) prevSlide();
    setTouchStart(null);
  };

  return (
    <div
      className="relative my-6 rounded-2xl overflow-hidden border border-line bg-white shadow-subtle group select-none"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Horizontal Sliding Track: Each card slides in from the right to the center */}
      <div
        className="flex transition-transform duration-700 ease-out will-change-transform"
        style={{ transform: `translateX(-${current * 100}%)` }}
      >
        {deals.map((deal) => {
          const off = discountPercent(deal.price, deal.compareAtPrice);
          const savings = deal.compareAtPrice ? deal.compareAtPrice - deal.price : 0;
          const href = `/product/${deal.id}`;
          const isAdded = addedId === deal.id;

          return (
            <div
              key={deal.id}
              className="w-full min-w-full shrink-0 grid gap-8 lg:grid-cols-[1.3fr_1fr] items-center p-6 sm:p-8 lg:p-10"
            >
              {/* Left Column: Authentic Retail Deal Presentation */}
              <div className="flex flex-col justify-center">
                {/* Eyebrow: Live Deal Status & Seller Attribution */}
                <div className="flex items-center gap-3 text-xs tracking-wider uppercase font-semibold text-ink-3 mb-3.5 flex-wrap">
                  <span className="text-critical font-bold flex items-center gap-1.5">
                    <span className="inline-block w-2 h-2 rounded-full bg-critical animate-pulse" />
                    SPECIAL DEAL
                  </span>
                  <span className="text-line-strong">•</span>
                  {deal.vendorName && (
                    <span className="text-ink-2 font-medium">
                      Sold by <span className="text-ink font-bold">{deal.vendorName}</span>
                    </span>
                  )}
                  {deal.categoryName && (
                    <>
                      <span className="text-line-strong">•</span>
                      <span className="text-ink-3">{deal.categoryName}</span>
                    </>
                  )}
                </div>

                {/* Product Headline - Clickable */}
                <Link href={href} className="group/title block">
                  <h2 className="text-2xl sm:text-3xl lg:text-[32px] font-display font-extrabold text-ink tracking-tight leading-tight line-clamp-2 group-hover/title:text-brand transition-colors">
                    {deal.name}
                  </h2>
                </Link>

                {/* Description */}
                <p className="mt-3 text-sm sm:text-[15px] text-ink-3 line-clamp-2 max-w-[54ch] leading-relaxed">
                  {deal.description || "Direct from verified independent seller on Hashnate marketplace."}
                </p>

                {/* Professional Retail Price Row */}
                <div className="mt-6 pt-5 border-t border-line/70 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                  <div className="flex items-center gap-2.5">
                    {off > 0 && (
                      <span className="px-2.5 py-1 rounded bg-critical text-white font-black text-sm tracking-tight">
                        -{off}%
                      </span>
                    )}
                    <span className="text-3xl sm:text-4xl font-extrabold text-ink tracking-tight num">
                      {lkr(deal.price)}
                    </span>
                  </div>

                  {deal.compareAtPrice && deal.compareAtPrice > deal.price && (
                    <div className="text-[13px] text-ink-3 flex items-center gap-2">
                      <span>M.R.P.:</span>
                      <span className="line-through text-ink-4 num">{lkr(deal.compareAtPrice)}</span>
                      <span className="text-positive font-bold num">Save {lkr(savings)}</span>
                    </div>
                  )}
                </div>

                {/* Action Row */}
                <div className="mt-6 flex items-center gap-3 flex-wrap">
                  <Link
                    href={href}
                    className="btn btn-dark btn-lg flex items-center gap-2 font-bold px-6 shadow-sm hover:shadow transition-all"
                  >
                    <span>Shop Deal</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>

                  <button
                    onClick={(e) => handleAdd(e, deal)}
                    className={`btn btn-lg flex items-center gap-2 font-semibold transition-all ${
                      isAdded
                        ? "bg-positive text-white border border-positive"
                        : "btn-secondary"
                    }`}
                  >
                    {isAdded ? (
                      <>
                        <Check className="w-4 h-4 stroke-[2.5]" />
                        <span>Added to Bag</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="w-4 h-4" />
                        <span>Add to Bag</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Right Column: Clean Framed Product Showcase */}
              <Link
                href={href}
                className="relative flex items-center justify-center aspect-[4/3] rounded-xl overflow-hidden bg-tile border border-line shadow-xs group/img hover:border-line-strong transition-all"
              >
                {deal.imageUrls && deal.imageUrls[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={deal.imageUrls[0]}
                    alt={deal.name}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover/img:scale-[1.03]"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-paper text-ink-3">
                    <Sparkles className="w-10 h-10 text-ink-4 mb-2" />
                    <span className="font-semibold text-base">{deal.name}</span>
                  </div>
                )}
              </Link>
            </div>
          );
        })}
      </div>

      {/* Minimal Slide Indicators */}
      {deals.length > 1 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-20">
            {deals.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrent(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                className={`transition-all rounded-full ${
                  idx === current
                    ? "w-7 h-2 bg-ink"
                    : "w-2 h-2 bg-line-strong hover:bg-ink-3"
                }`}
              />
            ))}
          </div>
      )}
    </div>
  );
}
