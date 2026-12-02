// Frontend shapes, mapped from the backend DTOs in api.ts.

export interface Category {
  id: number;
  name: string;
  slug: string;
  description?: string;
  active: boolean;
}

export type ProductStatus = "DRAFT" | "PENDING_APPROVAL" | "APPROVED" | "REJECTED" | "INACTIVE";

export interface Product {
  id: number;
  vendorId: number;
  vendorName?: string;
  categoryId: number;
  categoryName?: string;
  name: string;
  slug: string;
  sku: string;
  description: string;
  price: number;
  compareAtPrice?: number;
  imageUrls: string[];
  status?: ProductStatus;
  stock?: number;
  rating?: number;
  reviewsCount?: number;
  commissionRate?: number;
  isOfficialStore?: boolean;
  // Not stored by the backend yet; shown when present.
  brand?: string;
  specs?: string[];
  freeShipping?: boolean;
  cashOnDelivery?: boolean;
  location?: string;
}

export interface CartItem {
  id?: number;
  customerId: number;
  productId: number;
  vendorId: number;
  vendorName?: string;
  name: string;
  sku: string;
  imageUrl: string;
  quantity: number;
  unitPrice: number;
  commissionRate?: number;
}

export type VendorStatus = "PENDING_APPROVAL" | "VERIFIED" | "ACTIVE" | "SUSPENDED" | "REJECTED";
export type KycStatus = "NOT_SUBMITTED" | "PENDING_REVIEW" | "APPROVED" | "REJECTED" | "EXPIRED";

export interface Vendor {
  id: number;
  ownerUserId: number;
  storeName: string;
  slug: string;
  email: string;
  phone: string;
  description: string;
  status: VendorStatus;
  kycStatus: KycStatus;
  commissionPercent: number;
  statusReason?: string;
  platformOwned?: boolean;
}

export type OrderStatus =
  | "PENDING_PAYMENT"
  | "CONFIRMED"
  | "PROCESSING"
  | "READY_PACKED"
  | "SHIPPED"
  | "DELIVERED"
  | "COMPLETED"
  | "CANCELLED"
  | "RETURN_REFUNDED";

export interface OrderLine {
  id: number;
  productId: number;
  name: string;
  sku?: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  commissionRate?: number;
  commissionAmount?: number;
  vendorEarnings?: number;
}

export interface SubOrder {
  id: number;
  subOrderNumber: string;
  orderId: number;
  vendorId: number;
  vendorName?: string;
  status: OrderStatus;
  items: OrderLine[];
  total: number;
  commission: number;
  vendorEarnings: number;
  carrier?: string;
  trackingNumber?: string;
  dispatchedAt?: string;
  deliveredAt?: string;
}

export interface Order {
  id: number;
  orderNumber: string;
  customerId: number;
  customerName: string;
  customerEmail: string;
  status: OrderStatus;
  total: number;
  shippingAddress: string;
  createdAt: string;
  subOrders: SubOrder[];
}

export type SettlementStatus =
  | "PENDING_ELIGIBILITY"
  | "ELIGIBLE"
  | "STATEMENT_GENERATED"
  | "FINANCE_APPROVED"
  | "PAYOUT_PROCESSING"
  | "SETTLED"
  | "ON_HOLD"
  | "FAILED";

export interface Settlement {
  id: number;
  vendorId: number;
  statementNumber: string;
  grossSales: number;
  commission: number;
  shipping: number;
  refunds: number;
  netPayout: number;
  status: SettlementStatus;
  bankReference?: string;
  periodStart?: string;
  periodEnd?: string;
  paidAt?: string;
  createdAt?: string;
}

export type DisputeStatus =
  | "OPENED"
  | "VENDOR_RESPONDED"
  | "UNDER_NEGOTIATION"
  | "ESCALATED_TO_ADMIN"
  | "RESOLVED_BUYER_FAVORED"
  | "RESOLVED_SELLER_FAVORED"
  | "REJECTED"
  | "CLOSED";

export interface Dispute {
  id: number;
  disputeNumber: string;
  orderId: number;
  vendorId: number;
  customerId: number;
  type: string;
  status: DisputeStatus;
  reason: string;
  description?: string;
  vendorResponse?: string;
  adminNotes?: string;
  amount: number;
  createdAt: string;
}

export interface CheckoutRequest {
  customerId: number;
  customerEmail: string;
  customerName: string;
  shippingAddress: string;
  billingAddress: string;
  items: Array<{
    productId: number;
    vendorId: number;
    productName: string;
    sku: string;
    quantity: number;
    unitPrice: number;
    commissionRate: number;
  }>;
}

export interface AuthResult {
  token: string;
  userId: number;
  email: string;
  fullName: string;
  roles: string[];
  vendorId?: number;
}
