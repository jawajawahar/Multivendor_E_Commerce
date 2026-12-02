export interface PlatformSettings {
  // General & Branding
  marketplaceName: string;
  supportEmail: string;
  supportPhone: string;
  storeTagline: string;
  maintenanceMode: boolean;
  maintenanceMessage: string;

  // Checkout Payment Methods
  enableCod: boolean;
  enableCard: boolean;
  enableBankTransfer: boolean;
  enableUpi: boolean;

  // Commerce & Tax Rules
  defaultCommissionPercent: number;
  taxLabel: string;
  taxRatePercent: number;
  pricesIncludeTax: boolean;
  minOrderAmount: number;
  allowNewSellerApplications: boolean;

  // Security & Session
  sessionTimeoutMinutes: number;
  requireStrongPasswords: boolean;
  updatedAt?: string;
}

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  marketplaceName: "Hashnate Multi-Vendor Marketplace",
  supportEmail: "jawajawaharsha@gmail.com",
  supportPhone: "+94 75 257 2722",
  storeTagline:
    "Electronics & multi-vendor marketplace across Sri Lanka. Your payment is held securely in escrow and released to the seller only after delivery.",
  maintenanceMode: false,
  maintenanceMessage: "Scheduled maintenance is in progress. Checkout may be temporarily unavailable.",

  enableCod: true,
  enableCard: true,
  enableBankTransfer: true,
  enableUpi: false,

  defaultCommissionPercent: 10,
  taxLabel: "VAT",
  taxRatePercent: 0,
  pricesIncludeTax: true,
  minOrderAmount: 0,
  allowNewSellerApplications: true,

  sessionTimeoutMinutes: 60,
  requireStrongPasswords: true,
};
