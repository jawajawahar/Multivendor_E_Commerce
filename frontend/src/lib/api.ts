import {
  AuthResult,
  Category,
  CheckoutRequest,
  Dispute,
  Order,
  OrderLine,
  Product,
  ProductStatus,
  Settlement,
  SubOrder,
  Vendor,
  VendorStatus,
} from "./types";

// Empty by default: the browser calls /api/* on its own origin and next.config.ts proxies to the gateway,
// which avoids CORS (the gateway sends no CORS headers).
const GATEWAY_URL = process.env.NEXT_PUBLIC_API_GATEWAY_URL || "";

/** Platform commission sent with each order line. The order service expects a percentage. */
export const COMMISSION_PERCENT = 10;

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export async function request<T>(method: string, endpoint: string, body?: unknown): Promise<T> {
  let token: string | null = null;
  try {
    token = localStorage.getItem("jwt");
  } catch {}

  let res: Response;
  try {
    res = await fetch(`${GATEWAY_URL}${endpoint}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("Can’t reach the Hashnate server. Check that the backend is running.", 0);
  }

  const text = await res.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {}

  if (!res.ok) {
    const message =
      res.status === 401
        ? "Your session has expired. Sign in again."
        : res.status === 429
        ? "Too many requests. Wait a moment and try again."
        : json?.message?.replace(/^Internal Server Error:\s*/, "") || `Request failed (${res.status})`;
    throw new ApiError(message, res.status);
  }
  return (json && json.data !== undefined ? json.data : json) as T;
}

const num = (v: unknown) => (v === null || v === undefined ? 0 : Number(v));
const content = <T,>(page: any): T[] => (Array.isArray(page) ? page : page?.content ?? []);

const toProduct = (p: any): Product => ({
  id: p.id,
  vendorId: p.vendorId,
  vendorName: p.vendorStoreName ?? undefined,
  categoryId: p.categoryId,
  categoryName: p.categoryName,
  name: p.name,
  slug: p.slug,
  sku: p.sku,
  description: p.description ?? "",
  price: num(p.price),
  compareAtPrice: p.compareAtPrice ? num(p.compareAtPrice) : undefined,
  imageUrls: p.imageUrls ?? [],
  status: p.status,
  // availableStock isn't synced from inventory-service and reads 0, so treat 0 as unknown.
  stock: p.availableStock > 0 ? p.availableStock : undefined,
  rating: p.averageRating > 0 ? p.averageRating : undefined,
  reviewsCount: p.reviewCount || undefined,
  commissionRate: p.commissionRate !== null && p.commissionRate !== undefined ? num(p.commissionRate) : 10,
});

const toVendor = (v: any): Vendor => ({
  id: v.id,
  ownerUserId: v.ownerUserId,
  storeName: v.storeName,
  slug: v.storeSlug,
  email: v.businessEmail,
  phone: v.businessPhone,
  description: v.description ?? "",
  status: v.status,
  kycStatus: v.kycStatus,
  commissionPercent: num(v.commissionRatePercentage),
  statusReason: v.statusReason ?? undefined,
  platformOwned: Boolean(v.platformOwned),
});

const toLine = (i: any): OrderLine => ({
  id: i.id,
  productId: i.productId,
  name: i.productName,
  sku: i.productSku ?? undefined,
  quantity: i.quantity,
  unitPrice: num(i.unitPrice),
  lineTotal: num(i.lineTotal),
  commissionRate: i.platformCommissionRate ? num(i.platformCommissionRate) : undefined,
  commissionAmount: i.platformCommissionAmount ? num(i.platformCommissionAmount) : undefined,
  vendorEarnings: i.vendorNetEarnings ? num(i.vendorNetEarnings) : undefined,
});

const toSubOrder = (s: any): SubOrder => ({
  id: s.id,
  subOrderNumber: s.subOrderNumber,
  orderId: s.parentOrderId,
  vendorId: s.vendorId,
  vendorName: s.vendorStoreName ?? undefined,
  status: s.status,
  items: (s.items ?? []).map(toLine),
  total: num(s.totalAmount ?? s.subTotal),
  commission: num(s.platformCommissionTotal),
  vendorEarnings: num(s.vendorNetEarnings),
  carrier: s.carrierName ?? undefined,
  trackingNumber: s.trackingNumber ?? undefined,
  dispatchedAt: s.dispatchedAt ?? undefined,
  deliveredAt: s.deliveredAt ?? undefined,
});

const toOrder = (o: any): Order => ({
  id: o.id,
  orderNumber: o.orderNumber,
  customerId: o.customerId,
  customerName: o.customerName,
  customerEmail: o.customerEmail,
  status: o.overallStatus,
  total: num(o.grandTotal),
  shippingAddress: o.shippingAddress,
  createdAt: o.createdAt,
  subOrders: (o.vendorSubOrders ?? []).map(toSubOrder),
});

const toSettlement = (s: any): Settlement => ({
  id: s.id,
  vendorId: s.vendorId,
  statementNumber: s.statementNumber,
  grossSales: num(s.grossSales),
  commission: num(s.marketplaceCommission),
  shipping: num(s.shippingDeduction),
  refunds: num(s.refundsAdjustment),
  netPayout: num(s.netPayoutAmount),
  status: s.status,
  bankReference: s.bankReference ?? undefined,
  periodStart: s.periodStart ?? undefined,
  periodEnd: s.periodEnd ?? undefined,
  paidAt: s.paidAt ?? undefined,
  createdAt: s.createdAt ?? undefined,
});

const toDispute = (d: any): Dispute => ({
  id: d.id,
  disputeNumber: d.disputeNumber,
  orderId: d.orderId,
  vendorId: d.vendorId,
  customerId: d.customerId,
  type: d.disputeType,
  status: d.status,
  reason: d.reason,
  description: d.customerDescription ?? undefined,
  vendorResponse: d.vendorResponse ?? undefined,
  adminNotes: d.adminDecisionNotes ?? undefined,
  amount: num(d.disputedAmount),
  createdAt: d.createdAt,
});

export const api = {
  // Accounts
  login: (email: string, password: string) => request<AuthResult>("POST", "/api/v1/users/login", { email, password }),
  register: (u: { email: string; password: string; fullName: string; phoneNumber: string; roles: string[] }) =>
    request<{ id: number }>("POST", "/api/v1/users/register", u),
  assignVendor: (userId: number, vendorId: number) => request<void>("PUT", `/api/v1/users/${userId}/assign-vendor/${vendorId}`),

  // Catalog
  categories: () => request<Category[]>("GET", "/api/v1/categories"),
  allCategories: () => request<Category[]>("GET", "/api/v1/categories/all"),
  createCategory: (c: { name: string; description?: string; active?: boolean }) =>
    request<Category>("POST", "/api/v1/categories", c),
  updateCategory: (id: number, c: { name: string; description?: string; active?: boolean }) =>
    request<Category>("PUT", `/api/v1/categories/${id}`, c),
  setCategoryStatus: (id: number, active: boolean) =>
    request<Category>("PATCH", `/api/v1/categories/${id}/status?active=${active}`),
  liveProducts: async () => (await request<any[]>("GET", "/api/v1/products/keyset?limit=200")).map(toProduct),
  product: async (id: number) => toProduct(await request<any>("GET", `/api/v1/products/${id}`)),
  autocomplete: async (prefix: string) =>
    prefix.trim() ? request<string[]>("GET", `/api/v1/products/autocomplete?prefix=${encodeURIComponent(prefix)}&limit=8`) : [],
  vendorProducts: async (vendorId: number) => content<any>(await request("GET", `/api/v1/products/vendor/${vendorId}/all?size=200`)).map(toProduct),
  productsByStatus: async (status: ProductStatus) => content<any>(await request("GET", `/api/v1/products/status/${status}?size=200`)).map(toProduct),
  createProduct: async (p: { vendorId: number; categoryId: number; name: string; sku: string; description: string; price: number; compareAtPrice?: number; imageUrls: string[] }) =>
    toProduct(await request<any>("POST", "/api/v1/products", p)),
  updateProduct: async (
    id: number,
    p: {
      name: string;
      categoryId: number;
      sku: string;
      description: string;
      price: number;
      compareAtPrice?: number;
      imageUrls?: string[];
      stock?: number;
    }
  ) => toProduct(await request<any>("PUT", `/api/v1/products/${id}`, p)),
  setProductStatus: async (id: number, status: ProductStatus, commissionRate?: number) => {
    const query = commissionRate !== undefined
      ? `status=${status}&commissionRate=${commissionRate}`
      : `status=${status}`;
    return toProduct(await request<any>("PATCH", `/api/v1/products/${id}/status?${query}`));
  },
  setProductCommission: async (id: number, commissionRate: number) =>
    toProduct(await request<any>("PATCH", `/api/v1/products/${id}/commission?commissionRate=${commissionRate}`)),
  deleteProduct: (id: number) => request<void>("DELETE", `/api/v1/products/${id}`),
  setStock: (productId: number, vendorId: number, quantity: number) =>
    request("POST", "/api/v1/inventory/update", { productId, vendorId, quantity, lowStockThreshold: 10 }),
  vendorInventory: async (vendorId: number) =>
    (await request<any[]>("GET", `/api/v1/inventory/vendor/${vendorId}`)).map((i) => ({
      productId: i.productId as number,
      available: num(i.availableQuantity ?? i.quantity),
      lowStockThreshold: num(i.lowStockThreshold),
    })),

  // Stores
  vendorsByStatus: async (status: VendorStatus) => content<any>(await request("GET", `/api/v1/vendors?status=${status}&size=200`)).map(toVendor),
  vendor: async (id: number) => toVendor(await request<any>("GET", `/api/v1/vendors/${id}`)),
  vendorByOwner: async (userId: number) => toVendor(await request<any>("GET", `/api/v1/vendors/owner/${userId}`)),
  platformStore: async () => toVendor(await request<any>("GET", "/api/v1/vendors/platform-store")),
  ensurePlatformStore: async (v?: { storeName?: string; email?: string; description?: string }) =>
    toVendor(await request<any>("POST", "/api/v1/vendors/platform-store/ensure", v ?? {})),
  registerVendor: async (v: { ownerUserId: number; storeName: string; email: string; phone: string; description: string }) =>
    toVendor(await request<any>("POST", "/api/v1/vendors/register", v)),
  setVendorStatus: async (id: number, status: VendorStatus, reason?: string) => {
    const q = new URLSearchParams({ status });
    if (reason) q.append("reason", reason);
    return toVendor(await request<any>("PATCH", `/api/v1/vendors/${id}/status?${q.toString()}`));
  },
  setVendorKyc: async (id: number, status: string) => toVendor(await request<any>("PATCH", `/api/v1/vendors/${id}/kyc?status=${status}`)),

  // Orders
  checkout: async (o: CheckoutRequest) => toOrder(await request<any>("POST", "/api/v1/orders/checkout", o)),
  order: async (id: number) => toOrder(await request<any>("GET", `/api/v1/orders/${id}`)),
  customerOrders: async (customerId: number) => content<any>(await request("GET", `/api/v1/orders/customer/${customerId}?page=0&size=50`)).map(toOrder),
  vendorOrders: async (vendorId: number) => content<any>(await request("GET", `/api/v1/orders/vendor/${vendorId}?page=0&size=100`)).map(toSubOrder),
  setSubOrderStatus: async (id: number, status: string, carrier?: string, trackingNumber?: string, vendorId?: number) => {
    const q = new URLSearchParams({ status });
    if (vendorId !== undefined) q.append("vendorId", String(vendorId));
    if (carrier) q.append("carrier", carrier);
    if (trackingNumber) q.append("trackingNumber", trackingNumber);
    return toSubOrder(await request<any>("PATCH", `/api/v1/orders/sub-orders/${id}/status?${q}`));
  },
  addCartItem: (item: unknown) => request("POST", "/api/v1/cart/items", item),
  chargePayment: (p: { orderId: number; orderNumber: string; customerId: number; amount: number; paymentMethod: string }) =>
    request("POST", "/api/v1/payments/charge", { ...p, currency: "LKR", paymentGateway: "STRIPE" }),

  // Money
  vendorSettlements: async (vendorId: number) => content<any>(await request("GET", `/api/v1/settlements/vendor/${vendorId}?size=100`)).map(toSettlement),
  generateSettlement: async (s: { vendorId: number; grossSales: number; commission: number; shipping: number; refunds: number }) =>
    toSettlement(await request<any>("POST", "/api/v1/settlements/generate", s)),
  approveSettlement: async (id: number) => toSettlement(await request<any>("PATCH", `/api/v1/settlements/${id}/approve`)),
  paySettlement: async (id: number, bankRef: string) =>
    toSettlement(await request<any>("PATCH", `/api/v1/settlements/${id}/pay?bankRef=${encodeURIComponent(bankRef)}`)),

  // Disputes
  openDispute: async (d: { orderId: number; orderItemId: number; vendorId: number; customerId: number; disputeType: string; reason: string; description: string; disputedAmount: number }) =>
    toDispute(await request<any>("POST", "/api/v1/disputes", { ...d, evidenceUrls: [] })),
  vendorDisputes: async (vendorId: number) => content<any>(await request("GET", `/api/v1/disputes/vendor/${vendorId}?size=100`)).map(toDispute),
  customerDisputes: async (customerId: number) => content<any>(await request("GET", `/api/v1/disputes/customer/${customerId}?size=100`)).map(toDispute),
  respondDispute: async (id: number, response: string) =>
    toDispute(await request<any>("POST", `/api/v1/disputes/${id}/respond?response=${encodeURIComponent(response)}`)),
  resolveDispute: async (id: number, status: "RESOLVED_BUYER_FAVORED" | "RESOLVED_SELLER_FAVORED", notes: string) =>
    toDispute(await request<any>("POST", `/api/v1/disputes/${id}/resolve?status=${status}&notes=${encodeURIComponent(notes)}`)),

  // Reviews
  productReviews: async (productId: number, page = 0, size = 10) =>
    request<any>("GET", `/api/v1/products/${productId}/reviews?page=${page}&size=${size}`),
  productReviewSummary: async (productId: number) =>
    request<any>("GET", `/api/v1/products/${productId}/reviews/summary`),
  productReviewEligibility: async (productId: number, userId: number) =>
    request<any>("GET", `/api/v1/products/${productId}/reviews/eligibility?userId=${userId}`),
  addReview: async (productId: number, body: { userId: number; userName: string; rating: number; comment: string }) =>
    request<any>("POST", `/api/v1/products/${productId}/reviews`, body),

  // Customers & User Management
  customers: async () => request<any>("GET", "/api/v1/users/customers"),
  staff: async () => request<any>("GET", "/api/v1/users/staff"),
  allUsers: async () => request<any>("GET", "/api/v1/users/all"),
  customerOrderMetrics: async () => request<any>("GET", "/api/v1/orders/metrics/customers"),
  setUserStatus: async (id: number, active: boolean) =>
    request<any>("PATCH", `/api/v1/users/${id}/status?active=${active}`),
  setUserRole: async (id: number, role: "ROLE_ADMIN" | "ROLE_FINANCE" | "ROLE_SUPPORT_OPS") =>
    request<any>("PATCH", `/api/v1/users/${id}/role?role=${role}`),
  createStaff: async (body: { fullName: string; email: string; phoneNumber: string; password: string; role: "ROLE_ADMIN" | "ROLE_FINANCE" | "ROLE_SUPPORT_OPS" }) =>
    request<any>("POST", "/api/v1/users/register", {
      fullName: body.fullName,
      email: body.email,
      phoneNumber: body.phoneNumber,
      password: body.password,
      roles: [body.role],
    }),

  // Finance & Platform Ledger
  allOrders: async () => {
    const res = await request<any>("GET", "/api/v1/orders/all");
    const list: any[] = Array.isArray(res) ? res : res?.data || [];
    return list.map(toOrder);
  },
  allPayments: async () => {
    const res = await request<any>("GET", "/api/v1/payments/all");
    return (Array.isArray(res) ? res : res?.data || []) as any[];
  },
  allSettlements: async () => {
    const res = await request<any>("GET", "/api/v1/settlements/all");
    const list: any[] = Array.isArray(res) ? res : res?.data || [];
    return list.map(toSettlement);
  },

  // Sri Lanka Shipping & Logistics
  shippingRules: async () => request<any>("GET", "/api/v1/shipping/rules"),
  updateShippingRules: async (rules: any) => request<any>("POST", "/api/v1/shipping/rules", rules),
  bookCourierPickup: async (p: { subOrderId: number; carrierCode?: string; pickupNotes?: string }) =>
    request<any>("POST", "/api/v1/shipping/book-pickup", p),
  shippingConsignments: async () => request<any[]>("GET", "/api/v1/shipping/consignments"),
  sendShippingWebhook: async (p: { trackingNumber: string; milestone: string }) =>
    request<any>("POST", "/api/v1/shipping/webhook", p),
};

export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Try again.");
