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

export const SHOPPER_STAGE: Record<Stage, Label> = {
  TO_SHIP: { tone: "warning", label: "Seller is packing" },
  SHIPPED: { tone: "info", label: "On the way" },
  DELIVERED: { tone: "positive", label: "Delivered" },
  CANCELLED: { tone: "neutral", label: "Cancelled" },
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

export const CARRIERS = ["BlueDart Express", "Delhivery", "DTDC Logistics", "FedEx Express"];
