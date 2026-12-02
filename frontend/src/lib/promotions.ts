export type CouponAudienceRule =
  | "ALL_BUYERS"
  | "HIGH_SPENDERS"
  | "FREQUENT_BUYERS"
  | "ENGAGED_SHOPPERS"
  | "TARGETED_USER";

export interface PromoCoupon {
  id: string;
  code: string;
  discountType: "PERCENT" | "FLAT";
  discountValue: number;
  minSpend: number;
  maxUses: number;
  usedCount: number;
  expiresAt: string;
  active: boolean;
  audienceRule: CouponAudienceRule;
  minLifetimeSpend?: number;
  minOrders?: number;
  minMinutesSpent?: number;
  targetUserId?: number | null;
  targetUserLabel?: string;
  createdAt: string;
}

export interface SellerPromotion {
  id: string;
  vendorId: number;
  storeName: string;
  promoType: "FEATURED_BADGE" | "COMMISSION_DISCOUNT";
  title: string;
  note: string;
  badgeText?: string;
  discountPercent?: number;
  active: boolean;
  createdAt: string;
}

export interface PromotionsStore {
  coupons: PromoCoupon[];
  sellerPromotions: SellerPromotion[];
}

export interface UserEngagement {
  userId: number;
  activeSeconds: number;
  lastActiveAt: string;
}
