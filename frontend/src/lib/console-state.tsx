"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, errorMessage } from "./api";
import { readSession } from "./session";
import { Category, Dispute, Order, Product, Settlement, SubOrder, Vendor, VendorStatus } from "./types";

/* ---------------------------------------------------------------- Seller */

export interface SellerOrder extends SubOrder {
  customerName?: string;
  shippingAddress?: string;
  placedAt?: string;
}

interface SellerState {
  store: Vendor | null;
  listings: Product[];
  stock: Map<number, number>;
  categories: Category[];
  orders: SellerOrder[];
  settlements: Settlement[];
  disputes: Dispute[];
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
}

const SellerContext = createContext<SellerState | null>(null);

export function SellerProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<Omit<SellerState, "reload">>({
    store: null,
    listings: [],
    stock: new Map(),
    categories: [],
    orders: [],
    settlements: [],
    disputes: [],
    loading: true,
    error: null,
  });

  const reload = useCallback(async () => {
    const session = readSession();
    if (!session) return;
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const store = session.vendorId ? await api.vendor(session.vendorId) : await api.vendorByOwner(session.userId);
      const [listings, inventory, categories, subOrders, settlements, disputes] = await Promise.all([
        api.vendorProducts(store.id).catch(() => []),
        api.vendorInventory(store.id).catch(() => []),
        api.categories().catch(() => []),
        api.vendorOrders(store.id).catch(() => []),
        api.vendorSettlements(store.id).catch(() => []),
        api.vendorDisputes(store.id).catch(() => []),
      ]);
      // Sub-orders don't carry the buyer or address, so read them from each parent order.
      const parents = new Map<number, Order>();
      await Promise.all(
        Array.from(new Set(subOrders.map((s) => s.orderId))).map(async (id) => {
          try {
            parents.set(id, await api.order(id));
          } catch {}
        })
      );
      const orders: SellerOrder[] = subOrders
        .map((s) => ({ ...s, customerName: parents.get(s.orderId)?.customerName, shippingAddress: parents.get(s.orderId)?.shippingAddress, placedAt: parents.get(s.orderId)?.createdAt }))
        .sort((a, b) => b.id - a.id);
      setState({
        store,
        listings: listings.sort((a, b) => b.id - a.id),
        stock: new Map(inventory.map((i) => [i.productId, i.available])),
        categories,
        orders,
        settlements: settlements.sort((a, b) => b.id - a.id),
        disputes,
        loading: false,
        error: null,
      });
    } catch (e) {
      setState((s) => ({ ...s, loading: false, error: errorMessage(e) }));
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return <SellerContext.Provider value={{ ...state, reload }}>{children}</SellerContext.Provider>;
}

export function useSeller() {
  const ctx = useContext(SellerContext);
  if (!ctx) throw new Error("useSeller must be used inside SellerProvider");
  return ctx;
}

export function useOptionalSeller() {
  return useContext(SellerContext);
}

/* ----------------------------------------------------------------- Admin */

interface AdminState {
  stores: Vendor[];
  platformStore: Vendor | null;
  pendingProducts: Product[];
  subOrders: SubOrder[];
  settlements: Settlement[];
  disputes: Dispute[];
  storeName: (vendorId: number) => string;
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
}

const AdminContext = createContext<AdminState | null>(null);

const STORE_STATUSES: VendorStatus[] = ["PENDING_APPROVAL", "VERIFIED", "ACTIVE", "SUSPENDED", "REJECTED"];

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<Omit<AdminState, "reload" | "storeName" | "platformStore">>({
    stores: [],
    pendingProducts: [],
    subOrders: [],
    settlements: [],
    disputes: [],
    loading: true,
    error: null,
  });

  const reload = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const [storeLists, pendingProducts] = await Promise.all([
        Promise.all(STORE_STATUSES.map((st) => api.vendorsByStatus(st))),
        api.productsByStatus("PENDING_APPROVAL"),
      ]);
      const stores = storeLists.flat().sort((a, b) => b.id - a.id);
      // The backend has per-store endpoints only, so gather orders, payouts and disputes store by store.
      const trading = stores.filter((v) => v.status === "ACTIVE" || v.status === "SUSPENDED");
      const perStore = await Promise.all(
        trading.map(async (v) => {
          const [o, s, d] = await Promise.all([
            api.vendorOrders(v.id).catch(() => []),
            api.vendorSettlements(v.id).catch(() => []),
            api.vendorDisputes(v.id).catch(() => []),
          ]);
          return { o, s, d };
        })
      );
      setState({
        stores,
        pendingProducts,
        subOrders: perStore.flatMap((x) => x.o),
        settlements: perStore.flatMap((x) => x.s).sort((a, b) => b.id - a.id),
        disputes: perStore.flatMap((x) => x.d).sort((a, b) => b.id - a.id),
        loading: false,
        error: null,
      });
    } catch (e) {
      setState((s) => ({ ...s, loading: false, error: errorMessage(e) }));
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const storeName = (vendorId: number) => state.stores.find((v) => v.id === vendorId)?.storeName ?? `Store #${vendorId}`;
  const platformStore = state.stores.find((v) => v.platformOwned) ?? null;

  return <AdminContext.Provider value={{ ...state, platformStore, storeName, reload }}>{children}</AdminContext.Provider>;
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error("useAdmin must be used inside AdminProvider");
  return ctx;
}
