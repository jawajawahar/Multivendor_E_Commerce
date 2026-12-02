"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, errorMessage } from "./api";
import { CartItem, Category, Product, Vendor } from "./types";
import { clearSession, readSession, Session } from "./session";

interface StoreState {
  /** Approved products from every active store, with store names filled in. */
  products: Product[];
  /** Only categories that currently have products. */
  categories: Category[];
  stores: Vendor[];
  loading: boolean;
  loadError: string | null;
  reload: () => void;
  cart: CartItem[];
  cartCount: number;
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addToCart: (product: Product, quantity?: number) => void;
  updateQuantity: (productId: number, quantity: number) => void;
  removeItem: (productId: number) => void;
  clearCart: () => void;
  wishlistIds: number[];
  wishlistCount: number;
  isWishlisted: (productId: number) => boolean;
  toggleWishlist: (productId: number) => void;
  clearWishlist: () => void;
  session: Session | null;
  signOut: () => void;
}

const StoreContext = createContext<StoreState | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [stores, setStores] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlistIds, setWishlistIds] = useState<number[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [session, setSession] = useState<Session | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [prods, cats, active] = await Promise.all([api.liveProducts(), api.categories(), api.vendorsByStatus("ACTIVE")]);
      const storeById = new Map(active.map((v) => [v.id, v]));
      const catById = new Map(cats.map((c) => [c.id, c]));
      const visible = prods
        .filter((p) => storeById.has(p.vendorId))
        .map((p) => {
          const store = storeById.get(p.vendorId)!;
          return {
            ...p,
            vendorName: store.storeName,
            isOfficialStore: Boolean(store.platformOwned),
            categoryName: catById.get(p.categoryId)?.name ?? p.categoryName,
          };
        });
      const usedCats = new Set(visible.map((p) => p.categoryId));
      setProducts(visible);
      setCategories(cats.filter((c) => usedCats.has(c.id)));
      setStores(active.filter((v) => visible.some((p) => p.vendorId === v.id)));
    } catch (e) {
      setLoadError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    setSession(readSession());
    try {
      const stored = localStorage.getItem("cart");
      if (stored) setCart(JSON.parse(stored));
    } catch {}
    try {
      const storedWish = localStorage.getItem("wishlist");
      if (storedWish) {
        const parsed = JSON.parse(storedWish);
        if (Array.isArray(parsed)) setWishlistIds(parsed.filter((n) => typeof n === "number"));
      }
    } catch {}
  }, [load]);

  const persistWishlist = useCallback((next: number[]) => {
    setWishlistIds(next);
    try {
      localStorage.setItem("wishlist", JSON.stringify(next));
    } catch {}
  }, []);

  const toggleWishlist = useCallback(
    (productId: number) => {
      persistWishlist(
        wishlistIds.includes(productId)
          ? wishlistIds.filter((id) => id !== productId)
          : [...wishlistIds, productId]
      );
    },
    [wishlistIds, persistWishlist]
  );

  const isWishlisted = useCallback(
    (productId: number) => wishlistIds.includes(productId),
    [wishlistIds]
  );

  const persist = useCallback((next: CartItem[]) => {
    setCart(next);
    try {
      localStorage.setItem("cart", JSON.stringify(next));
    } catch {}
  }, []);

  const addToCart = useCallback(
    (product: Product, quantity = 1) => {
      if (cart.some((i) => i.productId === product.id)) {
        persist(cart.map((i) => (i.productId === product.id ? { ...i, quantity: i.quantity + quantity } : i)));
        return;
      }
      persist([
        ...cart,
        {
          customerId: session?.userId ?? 0,
          productId: product.id,
          vendorId: product.vendorId,
          vendorName: product.vendorName,
          name: product.name,
          sku: product.sku,
          imageUrl: product.imageUrls[0] || "",
          quantity,
          unitPrice: product.price,
          commissionRate: product.commissionRate ?? 10.0,
        },
      ]);
    },
    [cart, persist, session]
  );

  const value = useMemo<StoreState>(
    () => ({
      products,
      categories,
      stores,
      loading,
      loadError,
      reload: load,
      cart,
      cartCount: cart.reduce((s, i) => s + i.quantity, 0),
      isCartOpen,
      openCart: () => setIsCartOpen(true),
      closeCart: () => setIsCartOpen(false),
      addToCart,
      updateQuantity: (productId, quantity) =>
        persist(quantity <= 0 ? cart.filter((i) => i.productId !== productId) : cart.map((i) => (i.productId === productId ? { ...i, quantity } : i))),
      removeItem: (productId) => persist(cart.filter((i) => i.productId !== productId)),
      clearCart: () => persist([]),
      wishlistIds,
      wishlistCount: wishlistIds.length,
      isWishlisted,
      toggleWishlist,
      clearWishlist: () => persistWishlist([]),
      session,
      signOut: () => {
        clearSession();
        setSession(null);
      },
    }),
    [products, categories, stores, loading, loadError, load, cart, isCartOpen, addToCart, persist, wishlistIds, isWishlisted, toggleWishlist, persistWishlist, session]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
