"use client";

import { useEffect, useState } from "react";
import { seetuApi } from "@/lib/seetu-api";
import {
  AdminGroupDetail,
  CreateSeetuGroupRequest,
  SeetuGroupSummary,
} from "@/lib/seetu-types";
import { api } from "@/lib/api";
import { Product } from "@/lib/types";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  CreditCard,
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

  const loadGroups = (selectId?: number) => {
    setLoading(true);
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

  useEffect(() => {
    loadGroups();
  }, []);

  useEffect(() => {
    if (!selectedGroupId) {
      setSelectedGroupDetail(null);
      return;
    }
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
          <p className="text-sm text-ink-3 mt-0.5">
            Manage fixed-turn delivery queues, track member installments, and dispatch products.
          </p>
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
                  COMPLETED: "bg-slate-100 text-slate-600 border-slate-200",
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

                  {/* Tab 1: Turn Schedule */}
                  {activeTab === "TURNS" && (
                    <div className="bg-white rounded-2xl border border-line p-5 shadow-xs">
                      <div className="space-y-2.5">
                        {Array.from({ length: group.totalMembers }, (_, idx) => {
                          const turnNo = idx + 1;
                          const m = members.find((mem) => mem.tokenNumber === turnNo);
                          const draw = draws.find((d) => d.monthNumber === turnNo);
                          const isCurrent = group.status === "ACTIVE" && turnNo === currentTurn;

                          return (
                            <div
                              key={turnNo}
                              className={`p-4 rounded-xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-sm transition-all ${
                                isCurrent
                                  ? "bg-brand/5 border-brand shadow-xs"
                                  : draw
                                  ? "bg-emerald-50/50 border-emerald-200"
                                  : m
                                  ? "bg-white border-line"
                                  : "bg-paper/40 border-line border-dashed text-ink-4"
                              }`}
                            >
                              <div className="flex items-center gap-3.5">
                                <span
                                  className={`w-8 h-8 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                                    draw
                                      ? "bg-emerald-600 text-white"
                                      : isCurrent
                                      ? "bg-brand text-white"
                                      : "bg-paper text-ink-3 border border-line"
                                  }`}
                                >
                                  {turnNo}
                                </span>
                                <div>
                                  <div className="font-bold text-ink">
                                    {m ? m.fullName : `Turn #${turnNo} (Open Slot)`}
                                  </div>
                                  <div className="text-xs text-ink-3 mt-0.5">
                                    Delivery Month: <strong>Month {turnNo}</strong>
                                    {m && ` • Phone: ${m.phone}`}
                                  </div>
                                </div>
                              </div>

                              <div className="self-end sm:self-center">
                                {draw ? (
                                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    Delivered • #{draw.orderNumber || draw.id}
                                  </span>
                                ) : isCurrent ? (
                                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand text-white text-xs font-semibold">
                                    <Clock className="w-3.5 h-3.5" />
                                    Current Month
                                  </span>
                                ) : (
                                  <span className="text-xs text-ink-4 font-medium">Scheduled</span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Tab 2: Member Dues & Cash Payment Entry */}
                  {activeTab === "DUES" && (
                    <div className="bg-white rounded-2xl border border-line p-5 shadow-xs">
                      {members.length === 0 ? (
                        <div className="py-12 text-center text-sm text-ink-4">No members have joined yet.</div>
                      ) : (
                        <div className="space-y-3.5">
                          {members.map((m) => {
                            const paidCount = m.installments.filter((i) => i.status === "PAID").length;

                            return (
                              <div key={m.id} className="p-4 rounded-xl border border-line bg-paper/30">
                                <div className="flex justify-between items-center mb-3 pb-2 border-b border-line">
                                  <div>
                                    <span className="font-bold text-sm text-ink">{m.fullName}</span>
                                    <span className="text-xs text-ink-3 ml-2 font-medium">
                                      (Turn #{m.tokenNumber} &bull; Delivery: Month {m.tokenNumber})
                                    </span>
                                  </div>
                                  <span className="text-xs font-semibold text-ink-2 bg-paper px-2.5 py-1 rounded-lg">
                                    {paidCount} of {group.totalMembers} Paid
                                  </span>
                                </div>

                                <div className="flex flex-wrap gap-2">
                                  {m.installments.map((inst) => (
                                    <div
                                      key={inst.id}
                                      className={`px-3 py-1.5 rounded-lg border text-xs flex items-center gap-2 ${
                                        inst.status === "PAID"
                                          ? "bg-emerald-50 border-emerald-200 text-emerald-800 font-semibold"
                                          : "bg-white border-line text-ink"
                                      }`}
                                    >
                                      <span>M{inst.monthNumber}: ₹{inst.amount.toLocaleString("en-IN")}</span>
                                      {inst.status === "PAID" ? (
                                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                      ) : (
                                        <button
                                          onClick={() => {
                                            setSelectedInstallmentId(inst.id);
                                            setCashReference(`CASH-M${inst.monthNumber}-${m.tokenNumber}`);
                                          }}
                                          className="text-[11px] px-2 py-0.5 rounded bg-brand text-white font-medium hover:bg-brand-ink transition-colors"
                                        >
                                          Pay Cash
                                        </button>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Tab 3: Dispatch History */}
                  {activeTab === "HISTORY" && (
                    <div className="bg-white rounded-2xl border border-line p-5 shadow-xs">
                      {draws.length === 0 ? (
                        <div className="py-12 text-center text-sm text-ink-4">
                          No product reward orders have been dispatched yet.
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {draws.map((d) => (
                            <div key={d.id} className="p-4 rounded-xl border border-line bg-paper/40 flex justify-between items-center text-sm">
                              <div>
                                <div className="font-bold text-ink mb-0.5">
                                  Month {d.monthNumber} Product Dispatched
                                </div>
                                <div className="text-xs text-ink-3">
                                  Recipient: <strong>{d.winnerName}</strong> (Turn #{d.winnerToken}) &bull; Order #{d.orderNumber || "Pending"}
                                </div>
                              </div>
                              <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold flex items-center gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Delivered
                              </span>
                            </div>
                          ))}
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
    </div>
  );
}
