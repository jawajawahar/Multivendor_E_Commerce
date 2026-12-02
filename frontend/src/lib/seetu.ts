// Seetu (product chit): members pay monthly, one member per month wins the product by draw.
import type { Tone } from "@/components/ui/StatusMark";
import { request } from "./api";

export type SeetuStatus = "ENROLLING" | "ACTIVE" | "COMPLETED" | "CANCELLED";
export type InstallmentStatus = "PENDING" | "PENDING_VERIFICATION" | "PAID" | "REJECTED";
export type RewardOrderStatus = "PLACED" | "FAILED";

export interface SeetuGroup {
  id: number;
  title: string;
  description?: string;
  productId: number;
  vendorId: number;
  productName: string;
  productImageUrl?: string;
  productPrice: number;
  monthlyInstallment: number;
  totalMembers: number;
  enrolledCount: number;
  drawDayOfMonth: number;
  status: SeetuStatus;
  firstDrawDate?: string;
  nextDrawDate?: string;
  drawsCompleted: number;
  takenTokens: number[];
  createdAt: string;
}

export interface SeetuDraw {
  id: number;
  monthNumber: number;
  winnerToken: number;
  winnerName: string;
  eligibleCount: number;
  drawnAt: string;
  orderStatus: RewardOrderStatus;
  orderNumber?: string;
  orderError?: string;
}

export interface SeetuPublicMember {
  tokenNumber: number;
  displayName: string;
  wonMonth?: number;
}

export interface SeetuGroupDetail {
  group: SeetuGroup;
  members: SeetuPublicMember[];
  draws: SeetuDraw[];
}

export interface Installment {
  id: number;
  monthNumber: number;
  amount: number;
  dueDate?: string;
  status: InstallmentStatus;
  paymentMethod?: "ONLINE" | "CASH";
  paymentReference?: string;
  paidAt?: string;
  overdue: boolean;
}

export interface Membership {
  group: SeetuGroup;
  memberId: number;
  /** Hidden until the member spins the wheel. */
  tokenNumber?: number;
  spun: boolean;
  wonMonth?: number;
  winningDraw?: SeetuDraw;
  installments: Installment[];
  amountPaid: number;
  amountRemaining: number;
  canLeave: boolean;
}

export interface AdminMember {
  memberId: number;
  userId: number;
  fullName: string;
  email?: string;
  phone: string;
  deliveryAddress: string;
  bankAccountNumber?: string;
  tokenNumber: number;
  spun: boolean;
  joinedAt: string;
  wonMonth?: number;
  installments: Installment[];
  totalDue: number;
  amountPaid: number;
  amountRemaining: number;
  behindOnPayments: boolean;
}

export interface SpinResult {
  tokenNumber: number;
  totalMembers: number;
  revealedTokens: number[];
}

export interface AdminGroupDetail {
  group: SeetuGroup;
  members: AdminMember[];
  draws: SeetuDraw[];
}

export interface DrawResult {
  group: SeetuGroup;
  draw: SeetuDraw;
  winner: AdminMember;
  eligibleTokens: number[];
}

const num = (v: unknown) => (v === null || v === undefined ? 0 : Number(v));
const opt = <T,>(v: T | null | undefined) => (v === null ? undefined : v);

const toGroup = (g: any): SeetuGroup => ({
  ...g,
  description: opt(g.description),
  productImageUrl: opt(g.productImageUrl),
  firstDrawDate: opt(g.firstDrawDate),
  nextDrawDate: opt(g.nextDrawDate),
  productPrice: num(g.productPrice),
  monthlyInstallment: num(g.monthlyInstallment),
  takenTokens: g.takenTokens ?? [],
});

const toInstallment = (i: any): Installment => ({
  ...i,
  amount: num(i.amount),
  dueDate: opt(i.dueDate),
  paymentMethod: opt(i.paymentMethod),
  paymentReference: opt(i.paymentReference),
  paidAt: opt(i.paidAt),
});

const toDraw = (d: any): SeetuDraw => ({ ...d, orderNumber: opt(d.orderNumber), orderError: opt(d.orderError) });

const toMembership = (m: any): Membership => ({
  ...m,
  group: toGroup(m.group),
  tokenNumber: opt(m.tokenNumber),
  wonMonth: opt(m.wonMonth),
  winningDraw: m.winningDraw ? toDraw(m.winningDraw) : undefined,
  installments: (m.installments ?? []).map(toInstallment),
  amountPaid: num(m.amountPaid),
  amountRemaining: num(m.amountRemaining),
});

const toAdminMember = (m: any): AdminMember => ({
  ...m,
  email: opt(m.email),
  bankAccountNumber: opt(m.bankAccountNumber),
  wonMonth: opt(m.wonMonth),
  installments: (m.installments ?? []).map(toInstallment),
  totalDue: num(m.totalDue),
  amountPaid: num(m.amountPaid),
  amountRemaining: num(m.amountRemaining),
});

export const seetuApi = {
  // Shoppers
  groups: async () => (await request<any[]>("GET", "/api/v1/seetu/groups")).map(toGroup),
  group: async (id: number): Promise<SeetuGroupDetail> => {
    const d = await request<any>("GET", `/api/v1/seetu/groups/${id}`);
    return { group: toGroup(d.group), members: d.members.map((m: any) => ({ ...m, wonMonth: opt(m.wonMonth) })), draws: d.draws.map(toDraw) };
  },
  join: async (id: number, body: { fullName: string; phone: string; deliveryAddress: string; bankAccountNumber: string }) =>
    toMembership(await request<any>("POST", `/api/v1/seetu/groups/${id}/join`, body)),
  spin: (id: number) => request<SpinResult>("POST", `/api/v1/seetu/groups/${id}/spin`),
  leave: (id: number) => request<void>("DELETE", `/api/v1/seetu/groups/${id}/membership`),
  mine: async () => (await request<any[]>("GET", "/api/v1/seetu/me")).map(toMembership),
  pay: async (installmentId: number) => toInstallment(await request<any>("POST", `/api/v1/seetu/installments/${installmentId}/pay`)),

  // Admins
  adminGroups: async () => (await request<any[]>("GET", "/api/v1/seetu/admin/groups")).map(toGroup),
  adminGroup: async (id: number): Promise<AdminGroupDetail> => {
    const d = await request<any>("GET", `/api/v1/seetu/admin/groups/${id}`);
    return { group: toGroup(d.group), members: d.members.map(toAdminMember), draws: d.draws.map(toDraw) };
  },
  createGroup: async (g: { title: string; description?: string; productId: number; totalMembers: number; monthlyInstallment?: number; drawDayOfMonth: number }) =>
    toGroup(await request<any>("POST", "/api/v1/seetu/admin/groups", g)),
  cancelGroup: async (id: number) => toGroup(await request<any>("POST", `/api/v1/seetu/admin/groups/${id}/cancel`)),
  draw: async (id: number): Promise<DrawResult> => {
    const r = await request<any>("POST", `/api/v1/seetu/admin/groups/${id}/draw`);
    return { group: toGroup(r.group), draw: toDraw(r.draw), winner: toAdminMember(r.winner), eligibleTokens: r.eligibleTokens };
  },
  recordCash: async (installmentId: number, reference?: string) =>
    toInstallment(await request<any>("POST", `/api/v1/seetu/admin/installments/${installmentId}/record-cash`, { reference })),
  retryOrder: async (drawId: number) => toDraw(await request<any>("POST", `/api/v1/seetu/admin/draws/${drawId}/retry-order`)),
};


export { lkr } from "./format";

export const SEETU_STATUS: Record<SeetuStatus, { tone: Tone; label: string }> = {
  ENROLLING: { tone: "warning", label: "Taking members" },
  ACTIVE: { tone: "positive", label: "Draws running" },
  COMPLETED: { tone: "neutral", label: "Finished" },
  CANCELLED: { tone: "neutral", label: "Cancelled" },
};

/** The installment a member should pay next, if any. */
export const nextDue = (installments: Installment[]) => installments.find((i) => i.status === "PENDING");

/** True when every installment up to and including `month` is paid, i.e. the member is in that month's draw. */
export const paidThrough = (installments: Installment[], month: number) =>
  installments.filter((i) => i.monthNumber <= month).every((i) => i.status === "PAID");
