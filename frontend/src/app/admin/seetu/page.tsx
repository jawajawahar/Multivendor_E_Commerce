"use client";

import { useEffect, useState } from "react";
import { seetuApi } from "@/lib/seetu-api";
import {
  AdminGroupDetail,
  CreateSeetuGroupRequest,
  InstallmentView,
  PendingSlipView,
  SeetuGroupSummary,
} from "@/lib/seetu-types";
import { api } from "@/lib/api";
import { Product } from "@/lib/types";
import { SlipPreviewModal, SlipReviewTarget } from "@/components/seetu/SlipPreviewModal";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Eye,
  Gift,
  Package,
  Plus,
  Search,
  Truck,
  Users,
  X,
} from "lucide-react";

export default function AdminSeetuPage() {
  const [groups, setGroups] = useState<SeetuGroupSummary[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null);
  const [selectedGroupDetail, setSelectedGroupDetail] = useState<AdminGroupDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Filters & Search
  const [filter, setFilter] = useState<"ALL" | "ACTIVE" | "ENROLLING" | "COMPLETED">("ALL");
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<"TURNS" | "DUES" | "HISTORY">("TURNS");

  // Create Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [catalogProducts, setCatalogProducts] = useState<Product[]>([]);
  const [createForm, setCreateForm] = useState<CreateSeetuGroupRequest>({
    title: "",
    description: "",
    productId: 0,
    totalMembers: 10,
    monthlyInstallment: 0,
    drawDayOfMonth: 5,
  });

  // Action states
  const [actionLoading, setActionLoading] = useState(false);
  const [cashReference, setCashReference] = useState("");
  const [selectedInstallmentId, setSelectedInstallmentId] = useState<number | null>(null);
  const [collapsedMembers, setCollapsedMembers] = useState<Record<number, boolean>>({});
  const [duesMemberPage, setDuesMemberPage] = useState(0);
  const [pendingSlips, setPendingSlips] = useState<PendingSlipView[]>([]);
  const [reviewSlipTarget, setReviewSlipTarget] = useState<SlipReviewTarget | null>(null);
  const [slipActionBusy, setSlipActionBusy] = useState(false);

  const loadPendingSlips = () => {
    seetuApi
      .getPendingVerifications()
      .then((list) => setPendingSlips(Array.isArray(list) ? list : []))
      .catch(() => {});
  };

  const loadGroups = (selectId?: number) => {
    setLoading(true);
    loadPendingSlips();
    seetuApi
      .listAdminGroups()
      .then((data) => {
        const list = Array.isArray(data) ? data : [];
        setGroups(list);
        if (list.length > 0) {
          const toSelect = selectId || (selectedGroupId && list.some((g) => g.id === selectedGroupId) ? selectedGroupId : list[0].id);
          setSelectedGroupId(toSelect);
        }
      })
      .catch((err) => setError(err.message || "Failed to load Seetu schemes"))
      .finally(() => setLoading(false));
  };

  const refreshAllSeetuData = async () => {
    loadPendingSlips();
    if (selectedGroupId) {
      const detail = await seetuApi.getAdminGroup(selectedGroupId);
      setSelectedGroupDetail(detail);
    }
    loadGroups(selectedGroupId ?? undefined);
  };

  const handleApproveSlip = async (installmentId: number) => {
    setSlipActionBusy(true);
    setError(null);
    try {
      await seetuApi.approveSlip(installmentId);
      setReviewSlipTarget(null);
      setSuccessMsg("Bank slip verified & approved! Installment marked as Paid.");
      await refreshAllSeetuData();
    } catch (err: any) {
      setError(err.message || "Failed to approve bank slip");
    } finally {
      setSlipActionBusy(false);
    }
  };

  const handleRejectSlip = async (installmentId: number, reason: string) => {
    setSlipActionBusy(true);
    setError(null);
    try {
      await seetuApi.rejectSlip(installmentId, reason);
      setReviewSlipTarget(null);
      setSuccessMsg("Bank slip rejected. Member has been notified to re-upload.");
      await refreshAllSeetuData();
    } catch (err: any) {
      setError(err.message || "Failed to reject bank slip");
    } finally {
      setSlipActionBusy(false);
    }
  };

  const openMemberSlipModal = (groupTitle: string, memberName: string, tokenNo: number, inst: InstallmentView, canModerate: boolean) => {
    setReviewSlipTarget({
      installmentId: inst.id,
      title: `${groupTitle} · Month ${inst.monthNumber}`,
      subtitle: `${memberName} (Turn #${tokenNo})`,
      amount: inst.amount,
      bankName: inst.bankName,
      paymentReference: inst.paymentReference,
      depositDate: inst.depositDate,
      paymentNotes: inst.paymentNotes,
      slipFileName: inst.slipFileName,
      slipContentType: inst.slipContentType,
      submittedAt: inst.submittedAt,
      canModerate,
    });
  };

  useEffect(() => {
    loadGroups();
  }, []);

  useEffect(() => {
    if (!selectedGroupId) {
      setSelectedGroupDetail(null);
      return;
    }
    setDuesMemberPage(0);
    setDetailLoading(true);
    seetuApi
      .getAdminGroup(selectedGroupId)
      .then((data) => setSelectedGroupDetail(data))
      .catch((err) => setError(err.message || "Failed to load scheme details"))
      .finally(() => setDetailLoading(false));
  }, [selectedGroupId]);

  useEffect(() => {
    if (showCreateModal) {
      api.liveProducts().then((res: Product[]) => {
        const approved = res.filter((p: Product) => p.status === "APPROVED");
        setCatalogProducts(approved);
        if (approved.length > 0 && createForm.productId === 0) {
          const first = approved[0];
          const members = createForm.totalMembers || 10;
          const inst = Math.ceil(first.price / members);
          setCreateForm((prev) => ({
            ...prev,
            productId: first.id,
            title: `${first.name} (${members}-Month Scheme)`,
            monthlyInstallment: inst,
          }));
        }
      });
    }
  }, [showCreateModal]);

  const handleProductSelect = (prodId: number) => {
    const prod = catalogProducts.find((p) => p.id === prodId);
    if (!prod) return;
    const members = createForm.totalMembers || 10;
    const inst = Math.ceil(prod.price / members);
    setCreateForm((prev) => ({
      ...prev,
      productId: prod.id,
      title: `${prod.name} (${members}-Month Scheme)`,
      monthlyInstallment: inst,
    }));
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    setError(null);
    try {
      const created = await seetuApi.createGroup(createForm);
      setShowCreateModal(false);
      setSuccessMsg(`Created scheme: ${created?.title || createForm.title}`);
      loadGroups(created?.id);
    } catch (err: any) {
      setError(err.message || "Failed to create scheme");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDispatchTurn = async () => {
    if (!selectedGroupId || !selectedGroupDetail) return;
    const currentTurn = selectedGroupDetail.group.drawsCompleted + 1;
    if (!confirm(`Dispatch Month ${currentTurn} product to Turn #${currentTurn} recipient?`)) {
      return;
    }
    setActionLoading(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const result = await seetuApi.runDraw(selectedGroupId);
      setSuccessMsg(`Month ${currentTurn} product dispatched to Turn #${result?.draw?.winnerToken || currentTurn}!`);
      const updated = await seetuApi.getAdminGroup(selectedGroupId);
      setSelectedGroupDetail(updated);
      loadGroups(selectedGroupId);
    } catch (err: any) {
      setError(err.message || "Failed to dispatch turn product");
    } finally {
      setActionLoading(false);
    }
  };

  const handleRecordCash = async (installmentId: number) => {
    setActionLoading(true);
    setError(null);
    try {
      await seetuApi.recordCash(installmentId, cashReference || "CASH-PAID");
      setSelectedInstallmentId(null);
      setCashReference("");
      setSuccessMsg("Cash installment payment recorded.");
      if (selectedGroupId) {
        const updated = await seetuApi.getAdminGroup(selectedGroupId);
        setSelectedGroupDetail(updated);
      }
    } catch (err: any) {
      setError(err.message || "Failed to record cash payment");
    } finally {
      setActionLoading(false);
    }
  };

  const filteredGroups = groups.filter((g) => {
    const matchesFilter = filter === "ALL" ? true : g.status === filter;
    const matchesSearch =
      g.title.toLowerCase().includes(search.toLowerCase()) ||
      g.productName.toLowerCase().includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  return (
    <div className="p-5 sm:p-8 max-w-[1520px] mx-auto min-h-screen">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 pb-5 border-b border-line">
        <div>
          <h1 className="text-2xl font-bold text-ink tracking-tight">Product Chit Schemes</h1>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="btn btn-primary bg-brand text-white hover:bg-brand-ink text-sm font-semibold flex items-center gap-2 shadow-xs"
        >
          <Plus className="w-4 h-4" />
          Create Scheme
        </button>
      </div>

      {/* Notifications */}
      {error && (
        <div className="p-3.5 mb-5 rounded-xl bg-critical/10 border border-critical/20 text-critical text-sm font-medium flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="p-1 hover:opacity-75">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {successMsg && (
        <div className="p-3.5 mb-5 rounded-xl bg-positive/10 border border-positive/20 text-positive text-sm font-medium flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg(null)} className="p-1 hover:opacity-75">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Pending Bank Slip Verifications Queue */}
      {pendingSlips.length > 0 && (
        <div className="mb-6 bg-white rounded-2xl border border-amber-200 shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 bg-amber-50/80 border-b border-amber-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-amber-700" />
              <h2 className="text-sm font-bold text-amber-950">
                Pending Bank Slip Verifications ({pendingSlips.length})
              </h2>
            </div>
            <span className="text-xs text-amber-800 font-medium">
              Verify uploaded bank receipts before marking monthly installments Paid
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-line bg-paper/60 text-[11px] font-bold uppercase tracking-wider text-ink-3">
                  <th className="py-2.5 px-4">Member</th>
                  <th className="py-2.5 px-4">Seetu Scheme</th>
                  <th className="py-2.5 px-4">Month</th>
                  <th className="py-2.5 px-4">Bank &amp; Reference</th>
                  <th className="py-2.5 px-4 text-right">Amount</th>
                  <th className="py-2.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {pendingSlips.map((s) => (
                  <tr key={s.installmentId} className="hover:bg-paper/40">
                    <td className="py-3 px-4">
                      <span className="font-bold text-ink block">{s.memberName}</span>
                      <span className="text-xs text-ink-3 font-mono">
                        Turn #{s.tokenNumber} {s.memberPhone ? `• ${s.memberPhone}` : ""}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-semibold text-ink">{s.groupTitle}</td>
                    <td className="py-3 px-4 font-semibold text-ink whitespace-nowrap">Month {s.monthNumber}</td>
                    <td className="py-3 px-4 text-xs">
                      <span className="font-bold text-ink block">{s.bankName || "—"}</span>
                      <span className="font-mono text-ink-3">{s.paymentReference || "—"}</span>
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-ink num whitespace-nowrap">
                      ₹{s.amount.toLocaleString("en-IN")}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedGroupId(s.groupId);
                          setReviewSlipTarget({
                            installmentId: s.installmentId,
                            title: `${s.groupTitle} · Month ${s.monthNumber}`,
                            subtitle: `${s.memberName} (Turn #${s.tokenNumber})`,
                            amount: s.amount,
                            bankName: s.bankName,
                            paymentReference: s.paymentReference,
                            depositDate: s.depositDate,
                            paymentNotes: s.paymentNotes,
                            slipFileName: s.slipFileName,
                            slipContentType: s.slipContentType,
                            submittedAt: s.submittedAt,
                            canModerate: true,
                          });
                        }}
                        className="btn btn-sm bg-brand text-white hover:bg-brand-ink text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        <Eye className="w-3.5 h-3.5" /> Review &amp; Verify
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Main Split-Pane View (Clean, No Horizontal Scroll) */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Scheme Selector (~35%) */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-line p-4 shadow-xs">
          {/* Search Input */}
          <div className="relative mb-3">
            <Search className="w-4 h-4 text-ink-4 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search schemes or products..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-line text-sm text-ink placeholder:text-ink-4 focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand/20 transition-all"
            />
          </div>

          {/* Clean Segment Tabs (Fixes button clipping and text cut-off) */}
          <div className="bg-paper p-1 rounded-xl flex gap-1 mb-4">
            {(
              [
                { id: "ALL", label: "All" },
                { id: "ACTIVE", label: "Active" },
                { id: "ENROLLING", label: "Enrolling" },
                { id: "COMPLETED", label: "Done" },
              ] as const
            ).map((t) => {
              const active = filter === t.id;
              const count =
                t.id === "ALL"
                  ? groups.length
                  : groups.filter((g) => g.status === t.id).length;

              return (
                <button
                  key={t.id}
                  onClick={() => setFilter(t.id)}
                  className={`flex-1 h-8 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all select-none ${
                    active
                      ? "bg-white text-ink shadow-xs"
                      : "text-ink-3 hover:text-ink hover:bg-white/50"
                  }`}
                >
                  <span>{t.label}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                      active ? "bg-paper text-ink font-bold" : "text-ink-4"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Scheme Cards List */}
          <div className="space-y-2 max-h-[calc(100vh-280px)] overflow-y-auto pr-1">
            {loading ? (
              <div className="py-16 text-center text-sm text-ink-4">Loading schemes...</div>
            ) : filteredGroups.length === 0 ? (
              <div className="py-16 text-center text-sm text-ink-4 bg-paper/50 rounded-xl border border-dashed border-line">
                No schemes found
              </div>
            ) : (
              filteredGroups.map((g) => {
                const isSelected = g.id === selectedGroupId;
                const progress = Math.min(100, Math.round((g.enrolledCount / g.totalMembers) * 100));

                const statusStyles = {
                  ACTIVE: "bg-teal-50 text-teal-700 border-teal-200/60",
                  ENROLLING: "bg-amber-50 text-amber-700 border-amber-200/60",
                  COMPLETED: "bg-[#EEF3FA] text-[#526586] border-[#DCE6F5]",
                  CANCELLED: "bg-rose-50 text-rose-700 border-rose-200",
                }[g.status] || "bg-paper text-ink-3 border-line";

                return (
                  <button
                    key={g.id}
                    onClick={() => setSelectedGroupId(g.id)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-start gap-3.5 group ${
                      isSelected
                        ? "bg-brand/5 border-brand ring-1 ring-brand/20 shadow-xs"
                        : "bg-white border-line hover:border-line-strong hover:bg-paper/40"
                    }`}
                  >
                    {/* Thumbnail */}
                    <div className="w-12 h-12 rounded-xl bg-paper border border-line p-1.5 flex items-center justify-center shrink-0">
                      {g.productImageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={g.productImageUrl}
                          alt={g.productName}
                          className="max-h-full max-w-full object-contain"
                        />
                      ) : (
                        <Package className="w-5 h-5 text-ink-4" />
                      )}
                    </div>

                    {/* Details */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="font-bold text-sm text-ink truncate group-hover:text-brand transition-colors">
                          {g.title}
                        </span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${statusStyles}`}>
                          {g.status.toLowerCase()}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs text-ink-3 mb-2">
                        <span className="font-semibold text-brand">
                          ₹{g.monthlyInstallment.toLocaleString("en-IN")}/mo
                        </span>
                        <span className="text-ink-4 font-medium">
                          {g.enrolledCount}/{g.totalMembers} slots
                        </span>
                      </div>

                      {/* Progress */}
                      <div className="w-full h-1.5 bg-paper rounded-full overflow-hidden">
                        <div className="h-full bg-brand rounded-full transition-all" style={{ width: `${progress}%` }} />
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Selected Scheme Workspace (~65%) */}
        <div className="lg:col-span-8 space-y-5">
          {detailLoading ? (
            <div className="bg-white rounded-2xl border border-line p-16 text-center text-sm text-ink-3 shadow-xs">
              Loading scheme details...
            </div>
          ) : !selectedGroupDetail ? (
            <div className="bg-white rounded-2xl border border-line p-16 text-center text-sm text-ink-3 shadow-xs">
              Select a scheme from the left to view members, turns, and dues.
            </div>
          ) : (
            (() => {
              const { group, members, draws } = selectedGroupDetail;
              const currentTurn = group.drawsCompleted + 1;
              const scheduledMember = members.find((m) => m.tokenNumber === currentTurn);

              const paidCurrentTurnCount = members.filter((m) =>
                m.installments.some((i) => i.monthNumber === currentTurn && i.status === "PAID")
              ).length;

              return (
                <>
                  {/* Scheme Overview Card */}
                  <div className="bg-white rounded-2xl border border-line p-6 shadow-xs">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-5 border-b border-line mb-5">
                      <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-xl bg-paper border border-line p-2 flex items-center justify-center shrink-0">
                          {group.productImageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={group.productImageUrl}
                              alt={group.productName}
                              className="max-h-full max-w-full object-contain"
                            />
                          ) : (
                            <Package className="w-6 h-6 text-ink-4" />
                          )}
                        </div>
                        <div>
                          <h2 className="text-xl font-bold text-ink">{group.title}</h2>
                          <p className="text-sm text-ink-3 mt-0.5">
                            {group.productName} &bull; ₹{group.productPrice.toLocaleString("en-IN")} total value
                          </p>
                        </div>
                      </div>

                      <div className="text-left sm:text-right">
                        <span className="text-xs uppercase font-semibold text-ink-4 block">Monthly Due</span>
                        <span className="text-2xl font-black text-brand">
                          ₹{group.monthlyInstallment.toLocaleString("en-IN")}
                        </span>
                        <span className="text-xs text-ink-3 block">per member</span>
                      </div>
                    </div>

                    {/* Quick Stats Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                      <div className="bg-paper p-3 rounded-xl">
                        <span className="text-xs text-ink-4 block font-medium">Status</span>
                        <span className="text-sm font-bold text-ink capitalize mt-0.5 block">{group.status.toLowerCase()}</span>
                      </div>
                      <div className="bg-paper p-3 rounded-xl">
                        <span className="text-xs text-ink-4 block font-medium">Duration</span>
                        <span className="text-sm font-bold text-ink mt-0.5 block">{group.totalMembers} Months</span>
                      </div>
                      <div className="bg-paper p-3 rounded-xl">
                        <span className="text-xs text-ink-4 block font-medium">Members Enrolled</span>
                        <span className="text-sm font-bold text-ink mt-0.5 block">
                          {group.enrolledCount} of {group.totalMembers}
                        </span>
                      </div>
                      <div className="bg-paper p-3 rounded-xl">
                        <span className="text-xs text-ink-4 block font-medium">Dispatch Day</span>
                        <span className="text-sm font-bold text-ink mt-0.5 block">{group.drawDayOfMonth}th of month</span>
                      </div>
                    </div>
                  </div>

                  {/* Active Turn Action Banner */}
                  {group.status === "ACTIVE" && (
                    <div className="bg-white rounded-2xl border border-brand/30 p-5 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                      <div>
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-brand/10 text-brand text-xs font-bold uppercase mb-1.5">
                          Month {currentTurn} of {group.totalMembers}
                        </div>
                        <h3 className="text-base font-bold text-ink">
                          Current Turn: {scheduledMember ? scheduledMember.fullName : `Turn #${currentTurn}`}
                        </h3>
                        <p className="text-xs text-ink-3 mt-0.5">
                          {paidCurrentTurnCount} of {group.totalMembers} members have paid their Month {currentTurn} dues.
                        </p>
                      </div>

                      <button
                        onClick={handleDispatchTurn}
                        disabled={actionLoading}
                        className="btn btn-primary bg-brand text-white hover:bg-brand-ink text-sm font-semibold shadow-xs whitespace-nowrap flex items-center gap-2"
                      >
                        <Truck className="w-4 h-4" />
                        {actionLoading ? "Dispatching..." : `Dispatch Month ${currentTurn} Product`}
                      </button>
                    </div>
                  )}

                  {/* Workspace Tabs */}
                  <div className="flex gap-2 border-b border-line pb-2">
                    {(
                      [
                        { id: "TURNS", label: "Turn Schedule" },
                        { id: "DUES", label: "Member Dues & Cash" },
                        { id: "HISTORY", label: `Dispatches (${draws.length})` },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                          activeTab === tab.id
                            ? "bg-brand text-white shadow-xs"
                            : "text-ink-3 hover:text-ink hover:bg-white"
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {/* Tab 1: Turn Schedule (Full Horizontal Table View) */}
                  {activeTab === "TURNS" && (
                    <div className="bg-white rounded-2xl border border-line shadow-xs overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                          <thead>
                            <tr className="border-b border-line bg-paper/70 text-[11px] font-bold uppercase tracking-wider text-ink-3">
                              <th className="py-3 px-4 w-[90px]">Turn #</th>
                              <th className="py-3 px-4">Member</th>
                              <th className="py-3 px-4">Phone</th>
                              <th className="py-3 px-4">Delivery Month</th>
                              <th className="py-3 px-4">Paid Dues</th>
                              <th className="py-3 px-4 text-right">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-line">
                            {Array.from({ length: group.totalMembers }, (_, idx) => {
                              const turnNo = idx + 1;
                              const m = members.find((mem) => mem.tokenNumber === turnNo);
                              const draw = draws.find((d) => d.monthNumber === turnNo);
                              const isCurrent = group.status === "ACTIVE" && turnNo === currentTurn;
                              const paidCount = m ? m.installments.filter((i) => i.status === "PAID").length : 0;

                              return (
                                <tr
                                  key={turnNo}
                                  className={`transition-colors ${
                                    isCurrent
                                      ? "bg-brand/5"
                                      : draw
                                      ? "bg-emerald-50/40"
                                      : m
                                      ? "bg-white hover:bg-paper/40"
                                      : "bg-paper/30 text-ink-4"
                                  }`}
                                >
                                  <td className="py-3 px-4 whitespace-nowrap">
                                    <span
                                      className={`w-7 h-7 rounded-full text-xs font-bold inline-flex items-center justify-center ${
                                        draw
                                          ? "bg-emerald-600 text-white"
                                          : isCurrent
                                          ? "bg-brand text-white"
                                          : "bg-paper text-ink-3 border border-line"
                                      }`}
                                    >
                                      {turnNo}
                                    </span>
                                  </td>
                                  <td className="py-3 px-4">
                                    {m ? (
                                      <div>
                                        <span className="font-bold text-ink block">{m.fullName}</span>
                                        {m.email && <span className="text-xs text-ink-3">{m.email}</span>}
                                      </div>
                                    ) : (
                                      <span className="font-medium text-ink-4">Turn #{turnNo} (Open Slot)</span>
                                    )}
                                  </td>
                                  <td className="py-3 px-4 font-mono text-xs text-ink-2 whitespace-nowrap">
                                    {m?.phone || "—"}
                                  </td>
                                  <td className="py-3 px-4 font-semibold text-ink whitespace-nowrap">
                                    Month {turnNo}
                                  </td>
                                  <td className="py-3 px-4 text-xs font-semibold text-ink-2 whitespace-nowrap">
                                    {m ? `${paidCount} / ${group.totalMembers} Paid` : "—"}
                                  </td>
                                  <td className="py-3 px-4 text-right whitespace-nowrap">
                                    {draw ? (
                                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold">
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        Delivered • #{draw.orderNumber || draw.id}
                                      </span>
                                    ) : isCurrent ? (
                                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-brand text-white text-xs font-semibold">
                                        <Clock className="w-3.5 h-3.5" />
                                        Current Month
                                      </span>
                                    ) : m ? (
                                      <span className="inline-flex px-2.5 py-1 rounded-full bg-paper text-ink-3 border border-line text-xs font-medium">
                                        Scheduled
                                      </span>
                                    ) : (
                                      <span className="text-xs text-ink-4 font-medium">Open</span>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* Tab 2: Member Dues & Cash Payment Entry (Single Full Card with Member Pagination) */}
                  {activeTab === "DUES" && (
                    <div className="space-y-4">
                      {members.length === 0 ? (
                        <div className="bg-white rounded-2xl border border-line p-12 text-center text-sm text-ink-4 shadow-xs">
                          No members have joined yet.
                        </div>
                      ) : (() => {
                        const sortedMembers = [...members].sort((a, b) => a.tokenNumber - b.tokenNumber);
                        const safeIndex = Math.min(Math.max(0, duesMemberPage), Math.max(0, sortedMembers.length - 1));
                        const m = sortedMembers[safeIndex];

                        const sortedInstallments = [...m.installments].sort((a, b) => a.monthNumber - b.monthNumber);
                        const paidList = sortedInstallments.filter((i) => i.status === "PAID");
                        const paidCount = paidList.length;
                        const totalPaid = paidList.reduce((sum, i) => sum + i.amount, 0);
                        const totalDue = sortedInstallments.reduce((sum, i) => sum + i.amount, 0);
                        const nextUnpaid = sortedInstallments.find((i) => i.status !== "PAID");

                        const prevMember = safeIndex > 0 ? sortedMembers[safeIndex - 1] : null;
                        const nextMember = safeIndex < sortedMembers.length - 1 ? sortedMembers[safeIndex + 1] : null;

                        return (
                          <div className="space-y-4">
                            {/* Member Pagination Control Bar */}
                            <div className="bg-white rounded-2xl border border-line p-4 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
                              {/* Left: Current Member Indicator */}
                              <div className="flex items-center gap-3">
                                <span className="w-9 h-9 rounded-full bg-brand text-white font-bold inline-flex items-center justify-center text-sm shrink-0">
                                  #{m.tokenNumber}
                                </span>
                                <div>
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="font-bold text-base text-ink">{m.fullName}</span>
                                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-paper text-ink-2 border border-line">
                                      Member {safeIndex + 1} of {sortedMembers.length}
                                    </span>
                                  </div>
                                  <div className="text-xs text-ink-3 mt-0.5">
                                    Turn #{m.tokenNumber} (Month {m.tokenNumber} Delivery) • {paidCount} / {group.totalMembers} Paid
                                  </div>
                                </div>
                              </div>

                              {/* Right: Select Dropdown & Prev/Next Buttons */}
                              <div className="flex items-center gap-2 w-full md:w-auto justify-between md:justify-end">
                                <button
                                  type="button"
                                  disabled={safeIndex === 0}
                                  onClick={() => setDuesMemberPage((p) => Math.max(0, p - 1))}
                                  className="btn btn-secondary text-xs px-3 py-1.5 flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed"
                                  title="Previous Member"
                                >
                                  <ChevronLeft className="w-4 h-4" />
                                  <span>Prev</span>
                                </button>

                                <select
                                  value={safeIndex}
                                  onChange={(e) => setDuesMemberPage(Number(e.target.value))}
                                  className="input text-xs py-1.5 px-3 font-semibold bg-paper/50 max-w-[210px]"
                                >
                                  {sortedMembers.map((mem, idx) => (
                                    <option key={mem.id} value={idx}>
                                      #{mem.tokenNumber} {mem.fullName} (Month {mem.tokenNumber})
                                    </option>
                                  ))}
                                </select>

                                <button
                                  type="button"
                                  disabled={safeIndex === sortedMembers.length - 1}
                                  onClick={() => setDuesMemberPage((p) => Math.min(sortedMembers.length - 1, p + 1))}
                                  className="btn btn-secondary text-xs px-3 py-1.5 flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed"
                                  title="Next Member"
                                >
                                  <span>Next</span>
                                  <ChevronRight className="w-4 h-4" />
                                </button>
                              </div>
                            </div>

                            {/* Quick-Jump Member Pills */}
                            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 px-0.5 scrollbar-thin">
                              {sortedMembers.map((mem, idx) => {
                                const isCurrent = idx === safeIndex;
                                const isAllPaid = mem.installments.every((i) => i.status === "PAID");
                                return (
                                  <button
                                    key={mem.id}
                                    type="button"
                                    onClick={() => setDuesMemberPage(idx)}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border flex items-center gap-1.5 shrink-0 ${
                                      isCurrent
                                        ? "bg-brand text-white border-brand shadow-xs"
                                        : isAllPaid
                                        ? "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
                                        : "bg-white text-ink-2 border-line hover:bg-paper"
                                    }`}
                                  >
                                    <span
                                      className={`w-4 h-4 rounded-full text-[10px] inline-flex items-center justify-center font-bold ${
                                        isCurrent ? "bg-white/20 text-white" : "bg-paper text-ink"
                                      }`}
                                    >
                                      {mem.tokenNumber}
                                    </span>
                                    <span>{mem.fullName}</span>
                                    {isAllPaid && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
                                  </button>
                                );
                              })}
                            </div>

                            {/* Single Full Card for Active Member */}
                            <div className="bg-white rounded-2xl border border-line shadow-xs overflow-hidden">
                              {/* Member Summary Header */}
                              <div className="px-5 py-4 bg-paper/40 border-b border-line flex flex-wrap items-center justify-between gap-3">
                                <div className="flex items-center gap-3 text-left min-w-0">
                                  <span className="w-8 h-8 rounded-full bg-ink text-white text-xs font-bold inline-flex items-center justify-center shrink-0">
                                    {m.tokenNumber}
                                  </span>
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <span className="font-bold text-base text-ink">{m.fullName}</span>
                                      <span className="text-xs text-ink-3 font-medium">
                                        Delivery: Month {m.tokenNumber}
                                      </span>
                                      {m.phone && (
                                        <span className="text-xs font-mono text-ink-3">• {m.phone}</span>
                                      )}
                                    </div>
                                    <div className="text-xs text-ink-3 mt-0.5">
                                      Paid ₹{totalPaid.toLocaleString("en-IN")} of ₹{totalDue.toLocaleString("en-IN")}
                                    </div>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2.5 shrink-0">
                                  <span
                                    className={`text-xs font-bold px-2.5 py-1 rounded-full border ${
                                      paidCount === group.totalMembers
                                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                        : "bg-white text-ink-2 border-line"
                                    }`}
                                  >
                                    {paidCount} / {group.totalMembers} Paid
                                  </span>
                                  {nextUnpaid && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedInstallmentId(nextUnpaid.id);
                                        setCashReference(`CASH-M${nextUnpaid.monthNumber}-${m.tokenNumber}`);
                                      }}
                                      className="text-xs px-3 py-1.5 rounded-lg bg-brand text-white font-semibold hover:bg-brand-ink transition-colors"
                                    >
                                      Pay M{nextUnpaid.monthNumber} Cash
                                    </button>
                                  )}
                                </div>
                              </div>

                              {/* Aligned Installments Table (Full 12 Months) */}
                              <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse text-sm">
                                  <thead>
                                    <tr className="border-b border-line bg-paper/60 text-[11px] font-bold uppercase tracking-wider text-ink-3">
                                      <th className="py-2.5 px-4 w-[110px]">Month</th>
                                      <th className="py-2.5 px-4">Due Date</th>
                                      <th className="py-2.5 px-4 text-right">Amount</th>
                                      <th className="py-2.5 px-4">Payment / Ref</th>
                                      <th className="py-2.5 px-4 text-center">Status</th>
                                      <th className="py-2.5 px-4 text-right w-[130px]">Action</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-line">
                                    {sortedInstallments.map((inst) => {
                                      const isPaid = inst.status === "PAID";
                                      const isPendingVerification = inst.status === "PENDING_VERIFICATION";
                                      const isRejected = inst.status === "REJECTED";
                                      const isOverdue = !isPaid && !isPendingVerification && (inst.status === "OVERDUE" || inst.overdue);
                                      return (
                                        <tr
                                          key={inst.id}
                                          className={
                                            isPaid
                                              ? "bg-emerald-50/35"
                                              : isPendingVerification
                                              ? "bg-amber-50/45"
                                              : isRejected || isOverdue
                                              ? "bg-rose-50/40"
                                              : "bg-white hover:bg-paper/40"
                                          }
                                        >
                                          <td className="py-2.5 px-4 font-semibold text-ink whitespace-nowrap">
                                            Month {inst.monthNumber}
                                          </td>
                                          <td className="py-2.5 px-4 text-xs text-ink-3 whitespace-nowrap">
                                            {inst.dueDate
                                              ? new Date(inst.dueDate).toLocaleDateString("en-GB", {
                                                  day: "2-digit",
                                                  month: "short",
                                                  year: "numeric",
                                                })
                                              : "—"}
                                          </td>
                                          <td className="py-2.5 px-4 text-right font-bold text-ink num whitespace-nowrap">
                                            ₹{inst.amount.toLocaleString("en-IN")}
                                          </td>
                                          <td className="py-2.5 px-4 text-xs text-ink-3 whitespace-nowrap">
                                            {isPaid || isPendingVerification || isRejected ? (
                                              <div>
                                                <span className="font-semibold text-ink block">
                                                  {inst.bankName || inst.paymentMethod || "Recorded"}
                                                </span>
                                                {inst.paymentReference && (
                                                  <span className="font-mono text-[11px] text-ink-3">
                                                    {inst.paymentReference}
                                                  </span>
                                                )}
                                              </div>
                                            ) : (
                                              "—"
                                            )}
                                          </td>
                                          <td className="py-2.5 px-4 text-center whitespace-nowrap">
                                            {isPaid ? (
                                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold">
                                                <CheckCircle2 className="w-3.5 h-3.5" />
                                                Paid
                                              </span>
                                            ) : isPendingVerification ? (
                                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-xs font-semibold">
                                                <Clock className="w-3.5 h-3.5" />
                                                Verify Slip
                                              </span>
                                            ) : isRejected ? (
                                              <span
                                                title={inst.rejectionReason || undefined}
                                                className="inline-flex px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 text-xs font-semibold"
                                              >
                                                Rejected
                                              </span>
                                            ) : isOverdue ? (
                                              <span className="inline-flex px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 text-xs font-semibold">
                                                Overdue
                                              </span>
                                            ) : (
                                              <span className="inline-flex px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-medium">
                                                Pending
                                              </span>
                                            )}
                                          </td>
                                          <td className="py-2.5 px-4 text-right whitespace-nowrap">
                                            {isPendingVerification ? (
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  openMemberSlipModal(group.title, m.fullName, m.tokenNumber, inst, true)
                                                }
                                                className="text-xs px-3 py-1 rounded-md bg-amber-600 text-white font-semibold hover:bg-amber-700 transition-colors inline-flex items-center gap-1"
                                              >
                                                <Eye className="w-3.5 h-3.5" /> Review Slip
                                              </button>
                                            ) : isPaid ? (
                                              <div className="inline-flex items-center gap-2">
                                                {inst.hasSlip && (
                                                  <button
                                                    type="button"
                                                    onClick={() =>
                                                      openMemberSlipModal(group.title, m.fullName, m.tokenNumber, inst, false)
                                                    }
                                                    className="text-xs font-semibold text-brand hover:underline"
                                                  >
                                                    View Slip
                                                  </button>
                                                )}
                                                <span className="text-xs text-ink-4">
                                                  {inst.paidAt
                                                    ? new Date(inst.paidAt).toLocaleDateString("en-GB", {
                                                        day: "2-digit",
                                                        month: "short",
                                                        year: "numeric",
                                                      })
                                                    : "Settled"}
                                                </span>
                                              </div>
                                            ) : (
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setSelectedInstallmentId(inst.id);
                                                  setCashReference(`CASH-M${inst.monthNumber}-${m.tokenNumber}`);
                                                }}
                                                className="text-xs px-3 py-1 rounded-md bg-brand text-white font-semibold hover:bg-brand-ink transition-colors"
                                              >
                                                Pay Cash
                                              </button>
                                            )}
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>

                              {/* Bottom Pagination Footer */}
                              <div className="px-5 py-3.5 bg-paper/50 border-t border-line flex flex-wrap items-center justify-between gap-3">
                                <div>
                                  {prevMember ? (
                                    <button
                                      type="button"
                                      onClick={() => setDuesMemberPage(safeIndex - 1)}
                                      className="btn btn-secondary text-xs px-3 py-1.5 flex items-center gap-1.5"
                                    >
                                      <ChevronLeft className="w-4 h-4" />
                                      <span>Prev: #{prevMember.tokenNumber} {prevMember.fullName}</span>
                                    </button>
                                  ) : (
                                    <div />
                                  )}
                                </div>

                                <div className="text-xs font-semibold text-ink-3">
                                  Member {safeIndex + 1} of {sortedMembers.length}
                                </div>

                                <div>
                                  {nextMember ? (
                                    <button
                                      type="button"
                                      onClick={() => setDuesMemberPage(safeIndex + 1)}
                                      className="btn btn-secondary text-xs px-3 py-1.5 flex items-center gap-1.5"
                                    >
                                      <span>Next: #{nextMember.tokenNumber} {nextMember.fullName}</span>
                                      <ChevronRight className="w-4 h-4" />
                                    </button>
                                  ) : (
                                    <div />
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  )}

                  {/* Tab 3: Dispatch History */}
                  {activeTab === "HISTORY" && (
                    <div className="bg-white rounded-2xl border border-line shadow-xs overflow-hidden">
                      {draws.length === 0 ? (
                        <div className="py-12 text-center text-sm text-ink-4">
                          No product reward orders have been dispatched yet.
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse text-sm">
                            <thead>
                              <tr className="border-b border-line bg-paper/70 text-[11px] font-bold uppercase tracking-wider text-ink-3">
                                <th className="py-3 px-4">Month</th>
                                <th className="py-3 px-4">Turn #</th>
                                <th className="py-3 px-4">Recipient</th>
                                <th className="py-3 px-4">Order #</th>
                                <th className="py-3 px-4 text-right">Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-line">
                              {draws.map((d) => (
                                <tr key={d.id} className="hover:bg-paper/40">
                                  <td className="py-3 px-4 font-bold text-ink whitespace-nowrap">Month {d.monthNumber}</td>
                                  <td className="py-3 px-4 font-mono text-xs text-ink-2 whitespace-nowrap">#{d.winnerToken}</td>
                                  <td className="py-3 px-4 font-semibold text-ink">{d.winnerName}</td>
                                  <td className="py-3 px-4 font-mono text-xs text-ink-3 whitespace-nowrap">
                                    {d.orderNumber || "Pending"}
                                  </td>
                                  <td className="py-3 px-4 text-right whitespace-nowrap">
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold">
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                      {d.orderStatus === "FAILED" ? "Retry Needed" : "Dispatched"}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}
                </>
              );
            })()
          )}
        </div>
      </div>

      {/* Record Cash Dialog */}
      {selectedInstallmentId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-panel">
            <h3 className="text-base font-bold text-ink mb-1">Record Cash Payment</h3>
            <p className="text-xs text-ink-3 mb-4">
              Enter cash receipt number or notes for this member installment payment:
            </p>

            <input
              type="text"
              value={cashReference}
              onChange={(e) => setCashReference(e.target.value)}
              className="input mb-4 text-sm"
              placeholder="e.g. CASH-RECEIPT-101"
            />

            <div className="flex gap-2">
              <button
                onClick={() => setSelectedInstallmentId(null)}
                className="btn btn-secondary flex-1 text-xs"
              >
                Cancel
              </button>
              <button
                onClick={() => handleRecordCash(selectedInstallmentId)}
                disabled={actionLoading}
                className="btn btn-primary bg-brand text-white hover:bg-brand-ink flex-1 text-xs font-bold"
              >
                {actionLoading ? "Saving..." : "Confirm Paid"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Scheme Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-panel max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-5 pb-3 border-b border-line">
              <h3 className="text-lg font-bold text-ink">Create New Scheme</h3>
              <button onClick={() => setShowCreateModal(false)} className="p-1 hover:opacity-75">
                <X className="w-5 h-5 text-ink-3" />
              </button>
            </div>

            <form onSubmit={handleCreateGroup} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-ink-2 mb-1.5">Select Product</label>
                <select
                  required
                  value={createForm.productId}
                  onChange={(e) => handleProductSelect(Number(e.target.value))}
                  className="w-full h-11 px-3.5 rounded-xl border border-line-strong text-sm font-medium focus:outline-none focus:border-brand"
                >
                  {catalogProducts.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — ₹{p.price.toLocaleString("en-IN")}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-2 mb-1.5">Scheme Title</label>
                <input
                  required
                  type="text"
                  value={createForm.title}
                  onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
                  className="input text-sm"
                  placeholder="e.g. iPhone 14 Pro Max (10-Month Scheme)"
                />
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-ink-2 mb-1.5">Members / Months</label>
                  <input
                    required
                    type="number"
                    min={2}
                    max={36}
                    value={createForm.totalMembers}
                    onChange={(e) => {
                      const m = Number(e.target.value);
                      const prod = catalogProducts.find((p) => p.id === createForm.productId);
                      const inst = prod ? Math.ceil(prod.price / m) : 0;
                      setCreateForm({ ...createForm, totalMembers: m, monthlyInstallment: inst });
                    }}
                    className="input text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink-2 mb-1.5">Monthly Due (₹)</label>
                  <input
                    required
                    type="number"
                    value={createForm.monthlyInstallment}
                    onChange={(e) =>
                      setCreateForm({ ...createForm, monthlyInstallment: Number(e.target.value) })
                    }
                    className="input text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-2 mb-1.5">Monthly Dispatch Day (1 – 28)</label>
                <input
                  required
                  type="number"
                  min={1}
                  max={28}
                  value={createForm.drawDayOfMonth}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, drawDayOfMonth: Number(e.target.value) })
                  }
                  className="input text-sm"
                />
                <span className="text-xs text-ink-4 mt-1.5 block">
                  Product will be dispatched on this day each month to the scheduled recipient.
                </span>
              </div>

              <div className="flex gap-2.5 pt-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn btn-secondary flex-1 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="btn btn-primary bg-brand text-white hover:bg-brand-ink flex-1 text-sm font-semibold"
                >
                  {actionLoading ? "Creating..." : "Create Scheme"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <SlipPreviewModal
        target={reviewSlipTarget}
        onClose={() => setReviewSlipTarget(null)}
        onApprove={handleApproveSlip}
        onReject={handleRejectSlip}
        busy={slipActionBusy}
      />
    </div>
  );
}
