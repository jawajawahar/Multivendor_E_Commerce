import { request } from "./api";
import {
  AdminGroupDetail,
  CreateSeetuGroupRequest,
  JoinSeetuRequest,
  MembershipView,
  PendingSlipView,
  SeetuDrawView,
  SeetuGroupDetail,
  SeetuGroupSummary,
  SpinResult,
  InstallmentView,
} from "./seetu-types";

// Helper to safely unwrap whether `request()` already extracted `data` or returned the wrapper
function unwrap<T>(res: any): T {
  if (res && typeof res === "object" && "data" in res && res.data !== undefined) {
    return res.data as T;
  }
  return res as T;
}

export const seetuApi = {
  // Shopper Endpoints
  async listOpenGroups(): Promise<SeetuGroupSummary[]> {
    const res = await request<any>("GET", "/api/v1/seetu/groups");
    return unwrap<SeetuGroupSummary[]>(res);
  },

  async getGroup(id: number): Promise<SeetuGroupDetail> {
    const res = await request<any>("GET", `/api/v1/seetu/groups/${id}`);
    return unwrap<SeetuGroupDetail>(res);
  },

  async joinGroup(id: number, req: JoinSeetuRequest): Promise<MembershipView> {
    const res = await request<any>("POST", `/api/v1/seetu/groups/${id}/join`, req);
    return unwrap<MembershipView>(res);
  },

  async spinWheel(id: number): Promise<SpinResult> {
    const res = await request<any>("POST", `/api/v1/seetu/groups/${id}/spin`);
    return unwrap<SpinResult>(res);
  },

  async leaveGroup(id: number): Promise<void> {
    await request<any>("DELETE", `/api/v1/seetu/groups/${id}/membership`);
  },

  async getMyMemberships(): Promise<MembershipView[]> {
    const res = await request<any>("GET", "/api/v1/seetu/me");
    return unwrap<MembershipView[]>(res);
  },

  async payInstallmentOnline(installmentId: number): Promise<InstallmentView> {
    const res = await request<any>(
      "POST",
      `/api/v1/seetu/installments/${installmentId}/pay`
    );
    return unwrap<InstallmentView>(res);
  },

  async submitBankSlip(
    installmentId: number,
    payload: { bankName: string; reference: string; depositDate?: string; notes?: string; slip: File }
  ): Promise<InstallmentView> {
    let token: string | null = null;
    try {
      token = localStorage.getItem("jwt");
    } catch {}

    const fd = new FormData();
    fd.append("bankName", payload.bankName);
    fd.append("reference", payload.reference);
    if (payload.depositDate) fd.append("depositDate", payload.depositDate);
    if (payload.notes) fd.append("notes", payload.notes);
    fd.append("slip", payload.slip);

    const res = await fetch(`/api/v1/seetu/installments/${installmentId}/submit-slip`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: fd,
    });
    const text = await res.text();
    let json: any = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {}
    if (!res.ok) {
      throw new Error(json?.message?.replace(/^Internal Server Error:\s*/, "") || `Failed to submit slip (${res.status})`);
    }
    return unwrap<InstallmentView>(json);
  },

  async fetchSlipBlobUrl(installmentId: number): Promise<{ url: string; contentType: string }> {
    let token: string | null = null;
    try {
      token = localStorage.getItem("jwt");
    } catch {}
    const res = await fetch(`/api/v1/seetu/installments/${installmentId}/slip`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      throw new Error(`Could not load payment slip (${res.status})`);
    }
    const blob = await res.blob();
    return { url: URL.createObjectURL(blob), contentType: blob.type || res.headers.get("content-type") || "" };
  },

  // Admin Endpoints
  async listAdminGroups(): Promise<SeetuGroupSummary[]> {
    const res = await request<any>("GET", "/api/v1/seetu/admin/groups");
    return unwrap<SeetuGroupSummary[]>(res);
  },

  async getAdminGroup(id: number): Promise<AdminGroupDetail> {
    const res = await request<any>("GET", `/api/v1/seetu/admin/groups/${id}`);
    return unwrap<AdminGroupDetail>(res);
  },

  async createGroup(req: CreateSeetuGroupRequest): Promise<SeetuGroupSummary> {
    const res = await request<any>("POST", "/api/v1/seetu/admin/groups", req);
    return unwrap<SeetuGroupSummary>(res);
  },

  async cancelGroup(id: number): Promise<SeetuGroupSummary> {
    const res = await request<any>("POST", `/api/v1/seetu/admin/groups/${id}/cancel`);
    return unwrap<SeetuGroupSummary>(res);
  },

  async runDraw(groupId: number): Promise<any> {
    const res = await request<any>("POST", `/api/v1/seetu/admin/groups/${groupId}/draw`);
    return unwrap<any>(res);
  },

  async recordCash(installmentId: number, reference?: string): Promise<InstallmentView> {
    const res = await request<any>(
      "POST",
      `/api/v1/seetu/admin/installments/${installmentId}/record-cash`,
      { reference }
    );
    return unwrap<InstallmentView>(res);
  },

  async getPendingVerifications(): Promise<PendingSlipView[]> {
    const res = await request<any>("GET", "/api/v1/seetu/admin/installments/pending-verification");
    return unwrap<PendingSlipView[]>(res);
  },

  async approveSlip(installmentId: number): Promise<InstallmentView> {
    const res = await request<any>("POST", `/api/v1/seetu/admin/installments/${installmentId}/approve`);
    return unwrap<InstallmentView>(res);
  },

  async rejectSlip(installmentId: number, reason: string): Promise<InstallmentView> {
    const res = await request<any>("POST", `/api/v1/seetu/admin/installments/${installmentId}/reject`, { reason });
    return unwrap<InstallmentView>(res);
  },

  async retryRewardOrder(drawId: number): Promise<SeetuDrawView> {
    const res = await request<any>(
      "POST",
      `/api/v1/seetu/admin/draws/${drawId}/retry-order`
    );
    return unwrap<SeetuDrawView>(res);
  },
};

