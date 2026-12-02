"use client";

import Link from "next/link";
import { ArrowRight, Heart, ShoppingBag, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store-context";
import { ProductCard } from "@/components/store/ProductCard";

export default function WishlistPage() {
  const { products, wishlistIds, clearWishlist, addToCart, openCart, loading } = useStore();
  const savedProducts = products.filter((p) => wishlistIds.includes(p.id));

  const moveAllToBag = () => {
    for (const p of savedProducts) {
      if ((p.stock ?? 1) > 0) addToCart(p, 1);
    }
    openCart();
  };

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-line">
        <div>
          <p className="eyebrow">Your collection</p>
          <h1 className="t-title mt-1">Saved items</h1>
          <p className="text-[14px] text-ink-3 mt-1">
            {savedProducts.length} {savedProducts.length === 1 ? "item" : "items"} saved for later
          </p>
        </div>
        {savedProducts.length > 0 && (
          <div className="flex items-center gap-2.5">
            <button onClick={moveAllToBag} className="btn btn-dark">
              <ShoppingBag className="w-4 h-4" />
              Add all to bag
            </button>
            <button onClick={clearWishlist} className="btn btn-secondary">
              <Trash2 className="w-4 h-4" />
              Clear all
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-8">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="card h-80 bg-tile/60" />
          ))}
        </div>
      ) : savedProducts.length === 0 ? (
        <div className="card p-12 text-center mt-8 max-w-lg mx-auto">
          <div className="w-12 h-12 rounded-full bg-paper border border-line flex items-center justify-center mx-auto text-ink-3">
            <Heart className="w-5 h-5" />
          </div>
          <h2 className="t-section mt-4">No saved items yet</h2>
          <p className="text-[14px] text-ink-3 mt-2">
            Tap the heart icon on any product to save it here while you compare prices or wait to check out.
          </p>
          <Link href="/" className="btn btn-dark mt-6 inline-flex">
            Browse marketplace
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-8">
          {savedProducts.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
