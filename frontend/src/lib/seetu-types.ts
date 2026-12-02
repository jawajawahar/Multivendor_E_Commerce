export type SeetuGroupStatus = "ENROLLING" | "ACTIVE" | "COMPLETED" | "CANCELLED";
export type InstallmentStatus = "PENDING" | "PENDING_VERIFICATION" | "PAID" | "REJECTED" | "OVERDUE";
export type PaymentMethod = "ONLINE" | "CASH" | "BANK_TRANSFER";
export type RewardOrderStatus = "PENDING" | "PLACED" | "FAILED";

export interface SeetuGroupSummary {
  id: number;
  title: string;
  description: string | null;
  productId: number;
  vendorId: number;
  productName: string;
  productImageUrl: string | null;
  productPrice: number;
  monthlyInstallment: number;
  totalMembers: number;
  enrolledCount: number;
  drawDayOfMonth: number;
  status: SeetuGroupStatus;
  firstDrawDate: string | null;
  nextDrawDate: string | null;
  drawsCompleted: number;
  takenTokens: number[];
  createdAt: string;
}

export interface PublicMember {
  tokenNumber: number;
  displayName: string;
  wonMonth: number | null;
}

export interface SeetuDrawView {
  id: number;
  monthNumber: number;
  winnerToken: number;
  winnerName: string;
  eligibleCount: number;
  drawnAt: string;
  orderStatus: RewardOrderStatus;
  orderNumber: string | null;
  orderError: string | null;
}

export interface SeetuGroupDetail {
  group: SeetuGroupSummary;
  members: PublicMember[];
  draws: SeetuDrawView[];
}

export interface InstallmentView {
  id: number;
  monthNumber: number;
  amount: number;
  dueDate: string | null;
  status: InstallmentStatus;
  paymentMethod: PaymentMethod | null;
  paymentReference: string | null;
  bankName: string | null;
  depositDate: string | null;
  paymentNotes: string | null;
  hasSlip: boolean;
  slipFileName: string | null;
  slipContentType: string | null;
  submittedAt: string | null;
  verifiedAt: string | null;
  rejectionReason: string | null;
  paidAt: string | null;
  overdue: boolean;
}

export interface PendingSlipView {
  installmentId: number;
  groupId: number;
  groupTitle: string;
  memberId: number;
  memberName: string;
  memberEmail: string | null;
  memberPhone: string | null;
  tokenNumber: number;
  monthNumber: number;
  amount: number;
  dueDate: string | null;
  bankName: string | null;
  paymentReference: string | null;
  depositDate: string | null;
  paymentNotes: string | null;
  slipFileName: string | null;
  slipContentType: string | null;
  submittedAt: string | null;
}

export interface MembershipView {
  group: SeetuGroupSummary;
  memberId: number;
  tokenNumber: number | null;
  spun: boolean;
  wonMonth: number | null;
  winningDraw: SeetuDrawView | null;
  installments: InstallmentView[];
}

export interface AdminMemberView {
  id: number;
  userId: number;
  fullName: string;
  email: string;
  phone: string;
  deliveryAddress: string;
  bankAccountNumber: string;
  tokenNumber: number;
  spun: boolean;
  wonMonth: number | null;
  joinedAt: string;
  installments: InstallmentView[];
}

export interface AdminGroupDetail {
  group: SeetuGroupSummary;
  members: AdminMemberView[];
  draws: SeetuDrawView[];
}

export interface SpinResult {
  tokenNumber: number;
  totalMembers: number;
  revealedTokens: number[];
}

export interface CreateSeetuGroupRequest {
  title: string;
  description?: string;
  productId: number;
  totalMembers: number;
  monthlyInstallment?: number;
  drawDayOfMonth: number;
}

export interface JoinSeetuRequest {
  fullName: string;
  phone: string;
  deliveryAddress: string;
  bankAccountNumber: string;
}

