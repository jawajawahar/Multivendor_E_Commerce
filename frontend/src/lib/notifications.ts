export type NotificationTarget =
  | "ALL_SELLERS"
  | "SINGLE_SELLER"
  | "ALL_BUYERS"
  | "SINGLE_BUYER"
  | "ALL_SEETU"
  | "SINGLE_SEETU"
  | "TO_ADMIN";

export type NotificationSeverity = "INFO" | "WARNING" | "URGENT";

export interface PlatformNotification {
  id: string;
  target: NotificationTarget;
  targetId?: number | null;
  targetLabel?: string;
  senderRole: "ADMIN" | "SELLER";
  senderName: string;
  senderVendorId?: number | null;
  title: string;
  message: string;
  severity: NotificationSeverity;
  createdAt: string;
  readBy: string[];
}
