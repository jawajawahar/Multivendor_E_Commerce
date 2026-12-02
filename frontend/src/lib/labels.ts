// Plain-language names for backend statuses, plus the tone used to colour them.
import type { Tone } from "@/components/ui/StatusMark";
import type { DisputeStatus, KycStatus, OrderStatus, ProductStatus, SettlementStatus, VendorStatus } from "./types";

type Label = { tone: Tone; label: string };

export const PRODUCT_STATUS: Record<ProductStatus, Label> = {
  DRAFT: { tone: "neutral", label: "Draft" },
  PENDING_APPROVAL: { tone: "warning", label: "Waiting for approval" },
  APPROVED: { tone: "positive", label: "Live in shop" },
  REJECTED: { tone: "critical", label: "Rejected" },
  INACTIVE: { tone: "neutral", label: "Hidden" },
};

export const STORE_STATUS: Record<VendorStatus, Label> = {
  PENDING_APPROVAL: { tone: "warning", label: "Waiting for approval" },
  VERIFIED: { tone: "info", label: "Verified" },
  ACTIVE: { tone: "positive", label: "Active" },
  SUSPENDED: { tone: "critical", label: "Suspended" },
  REJECTED: { tone: "neutral", label: "Declined" },
};

export const KYC_STATUS: Record<KycStatus, Label> = {
  NOT_SUBMITTED: { tone: "neutral", label: "Not submitted" },
  PENDING_REVIEW: { tone: "warning", label: "To review" },
  APPROVED: { tone: "positive", label: "Approved" },
  REJECTED: { tone: "critical", label: "Rejected" },
  EXPIRED: { tone: "neutral", label: "Expired" },
};

/** The four stages a package moves through, shared by the shopper and seller views. */
export type Stage = "TO_SHIP" | "SHIPPED" | "DELIVERED" | "CANCELLED";

export const stageOf = (s: OrderStatus): Stage =>
  s === "SHIPPED" ? "SHIPPED" : s === "DELIVERED" || s === "COMPLETED" ? "DELIVERED" : s === "CANCELLED" || s === "RETURN_REFUNDED" ? "CANCELLED" : "TO_SHIP";

export const SELLER_STAGE: Record<Stage, Label> = {
  TO_SHIP: { tone: "warning", label: "To ship" },
  SHIPPED: { tone: "info", label: "Shipped" },
  DELIVERED: { tone: "positive", label: "Delivered" },
  CANCELLED: { tone: "neutral", label: "Cancelled" },
};

export const ORDER_STATUS_INFO: Record<OrderStatus, { label: string; tone: Tone; badge: string; step: number; desc: string }> = {
  PENDING_PAYMENT: { label: "Payment Pending", tone: "warning", badge: "Awaiting Payment", step: 0, desc: "Customer is completing checkout payment" },
  CONFIRMED: { label: "To Route", tone: "warning", badge: "Awaiting Admin Route", step: 1, desc: "Order placed. Admin must route to seller store" },
  PROCESSING: { label: "Seller Packing", tone: "info", badge: "Seller Preparing", step: 2, desc: "Routed to seller. Store is preparing items" },
  READY_PACKED: { label: "Ready to Ship", tone: "info", badge: "Packed & Ready", step: 3, desc: "Package packed. Ready for courier pickup" },
  SHIPPED: { label: "In Transit", tone: "info", badge: "Dispatched", step: 4, desc: "Picked up by courier and on the way" },
  DELIVERED: { label: "Delivered", tone: "positive", badge: "Delivered", step: 5, desc: "Package handed over to customer" },
  COMPLETED: { label: "Completed", tone: "positive", badge: "Completed", step: 5, desc: "Order fulfilled and closed" },
  CANCELLED: { label: "Cancelled", tone: "neutral", badge: "Cancelled", step: 0, desc: "Order was cancelled" },
  RETURN_REFUNDED: { label: "Refunded", tone: "critical", badge: "Refunded", step: 0, desc: "Customer returned and refunded" },
};

export const SHOPPER_STAGE: Record<Stage, Label> = {
  TO_SHIP: { tone: "warning", label: "Seller is packing" },
  SHIPPED: { tone: "info", label: "On the way" },
  DELIVERED: { tone: "positive", label: "Delivered" },
  CANCELLED: { tone: "neutral", label: "Cancelled" },
};

export const SHOPPER_STATUS_LABEL: Record<OrderStatus, { label: string; tone: Tone }> = {
  PENDING_PAYMENT: { label: "Awaiting Payment", tone: "warning" },
  CONFIRMED: { label: "Order Placed · Awaiting Store Route", tone: "warning" },
  PROCESSING: { label: "Seller is Preparing & Packing", tone: "info" },
  READY_PACKED: { label: "Packed · Awaiting Courier Pickup", tone: "info" },
  SHIPPED: { label: "On the way · In Transit", tone: "info" },
  DELIVERED: { label: "Delivered", tone: "positive" },
  COMPLETED: { label: "Delivered", tone: "positive" },
  CANCELLED: { label: "Cancelled", tone: "neutral" },
  RETURN_REFUNDED: { label: "Refunded", tone: "critical" },
};

export const SETTLEMENT_STATUS: Record<SettlementStatus, Label> = {
  PENDING_ELIGIBILITY: { tone: "neutral", label: "Not yet due" },
  ELIGIBLE: { tone: "neutral", label: "Due" },
  STATEMENT_GENERATED: { tone: "warning", label: "To approve" },
  FINANCE_APPROVED: { tone: "info", label: "Approved, to pay" },
  PAYOUT_PROCESSING: { tone: "info", label: "Sending" },
  SETTLED: { tone: "positive", label: "Paid" },
  ON_HOLD: { tone: "critical", label: "On hold" },
  FAILED: { tone: "critical", label: "Failed" },
};

export const DISPUTE_STATUS: Record<DisputeStatus, Label> = {
  OPENED: { tone: "critical", label: "New" },
  VENDOR_RESPONDED: { tone: "warning", label: "Seller replied" },
  UNDER_NEGOTIATION: { tone: "warning", label: "In discussion" },
  ESCALATED_TO_ADMIN: { tone: "critical", label: "Needs admin" },
  RESOLVED_BUYER_FAVORED: { tone: "positive", label: "Refunded" },
  RESOLVED_SELLER_FAVORED: { tone: "neutral", label: "Closed, no refund" },
  REJECTED: { tone: "neutral", label: "Rejected" },
  CLOSED: { tone: "neutral", label: "Closed" },
};

export const isOpenDispute = (s: DisputeStatus) =>
  s === "OPENED" || s === "VENDOR_RESPONDED" || s === "UNDER_NEGOTIATION" || s === "ESCALATED_TO_ADMIN";

export const DISPUTE_TYPE_LABEL: Record<string, string> = {
  DAMAGED_ITEM: "Damaged item",
  WRONG_ITEM: "Wrong item",
  NOT_AS_DESCRIBED: "Not as described",
  DELIVERY_DELAY: "Late delivery",
};

export const CARRIERS = [
  "Koombiyo Delivery LK",
  "Domex Express Logistics",
  "PromptX Express Courier",
  "Pronto Lanka Express",
  "PickMe Flash Hyperlocal",
];
