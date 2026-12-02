"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { RefreshCw, Search } from "lucide-react";
import { errorMessage } from "@/lib/api";
import { formatDate, lkr } from "@/lib/format";
import { seetuApi } from "@/lib/seetu-api";
import { AdminGroupDetail, AdminMemberView } from "@/lib/seetu-types";
import { ActionError, PageHeader } from "@/components/console/ConsoleShell";
import { Dialog } from "@/components/ui/Dialog";

interface MemberRow {
  key: string;
  userId: number;
  fullName: string;
  email: string;
  phone: string;
  deliveryAddress: string;
  bankAccountNumber: string;
  enrollments: {
    groupId: number;
    groupTitle: string;
    productName: string;
    member: AdminMemberView;
  }[];
  paidAmount: number;
  dueAmount: number;
  paidCount: number;
  totalInstallments: number;
}

export default function AdminSeetuUsersPage() {
  const [details, setDetails] = useState<AdminGroupDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [groupFilter, setGroupFilter] = useState<string>("ALL");
  const [selected, setSelected] = useState<MemberRow | null>(null);
  const [busyInstallmentId, setBusyInstallmentId] = useState<number | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const groups = await seetuApi.listAdminGroups();
      const full = await Promise.all(groups.map((g) => seetuApi.getAdminGroup(g.id)));
      setDetails(full);
      setSelected((prev) => {
        if (!prev) return null;
        return null;
      });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const members = useMemo<MemberRow[]>(() => {
    const map = new Map<string, MemberRow>();

    for (const d of details) {
      if (groupFilter !== "ALL" && String(d.group.id) !== groupFilter) continue;

      for (const m of d.members) {
        const key = m.userId ? `u-${m.userId}` : `e-${m.email || m.id}`;
        const existing = map.get(key) ?? {
          key,
          userId: m.userId,
          fullName: m.fullName,
          email: m.email,
          phone: m.phone,
          deliveryAddress: m.deliveryAddress,
          bankAccountNumber: m.bankAccountNumber,
          enrollments: [],
          paidAmount: 0,
          dueAmount: 0,
          paidCount: 0,
          totalInstallments: 0,
        };

        existing.enrollments.push({
          groupId: d.group.id,
          groupTitle: d.group.title,
          productName: d.group.productName,
          member: m,
        });

        for (const inst of m.installments || []) {
          existing.totalInstallments += 1;
          if (inst.status === "PAID") {
            existing.paidCount += 1;
            existing.paidAmount += Number(inst.amount) || 0;
          } else {
            existing.dueAmount += Number(inst.amount) || 0;
          }
        }

        map.set(key, existing);
      }
    }

    const q = query.trim().toLowerCase();
    return Array.from(map.values())
      .filter((row) => {
        if (!q) return true;
        return (
          row.fullName?.toLowerCase().includes(q) ||
          row.email?.toLowerCase().includes(q) ||
          row.phone?.toLowerCase().includes(q) ||
          row.deliveryAddress?.toLowerCase().includes(q) ||
          row.enrollments.some((e) => e.groupTitle.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => b.dueAmount - a.dueAmount || a.fullName.localeCompare(b.fullName));
  }, [details, groupFilter, query]);

  const totals = useMemo(() => {
    const enrollments = members.reduce((s, m) => s + m.enrollments.length, 0);
    const collected = members.reduce((s, m) => s + m.paidAmount, 0);
    const remaining = members.reduce((s, m) => s + m.dueAmount, 0);
    return {
      uniqueMembers: members.length,
      enrollments,
      collected,
      remaining,
    };
  }, [members]);

  const handleRecordCash = async (installmentId: number) => {
    setBusyInstallmentId(installmentId);
    setError(null);
    try {
      await seetuApi.recordCash(installmentId, `CASH-${Date.now().toString().slice(-6)}`);
      setNotice("Cash installment recorded successfully.");
      await loadData();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusyInstallmentId(null);
    }
  };

  return (
    <>
      <PageHeader
        title="Seetu Users"
        actions={
          <div className="flex items-center gap-2">
            <Link href="/admin/seetu" className="btn btn-secondary text-xs font-semibold">
              Manage Schemes
            </Link>
            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className="btn btn-secondary font-semibold flex items-center gap-1.5"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
          </div>
        }
      />

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="rounded-xl border border-[#DCE6F5] bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">Seetu Members</p>
          <p className="num text-2xl font-extrabold text-[#0D2459] mt-1">{totals.uniqueMembers}</p>
        </div>
        <div className="rounded-xl border border-[#DCE6F5] bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">Active Enrollments</p>
          <p className="num text-2xl font-extrabold text-[#0D2459] mt-1">{totals.enrollments}</p>
        </div>
        <div className="rounded-xl border border-[#DCE6F5] bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">Total Collected</p>
          <p className="num text-2xl font-extrabold text-emerald-700 mt-1">{lkr(totals.collected)}</p>
        </div>
        <div className="rounded-xl border border-[#DCE6F5] bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">Pending Dues</p>
          <p className="num text-2xl font-extrabold text-[#0D2459] mt-1">{lkr(totals.remaining)}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Seetu member, phone, or scheme…"
            className="input !h-9.5 !pl-9 text-sm"
          />
        </div>

        <select
          aria-label="Filter by Seetu scheme"
          value={groupFilter}
          onChange={(e) => setGroupFilter(e.target.value)}
          className="input !h-9.5 !py-1 text-sm font-medium max-w-xs"
        >
          <option value="ALL">All Seetu Schemes ({details.length})</option>
          {details.map((d) => (
            <option key={d.group.id} value={String(d.group.id)}>
              {d.group.title} ({d.members.length} members)
            </option>
          ))}
        </select>
      </div>

      {notice && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {notice}
        </div>
      )}
      <div className="mb-4">
        <ActionError message={error} />
      </div>

      <div className="rounded-xl border border-[#DCE6F5] bg-white overflow-x-auto">
        {loading ? (
          <div className="p-10 text-center text-sm text-[#64748B]">Loading Seetu members…</div>
        ) : members.length === 0 ? (
          <div className="p-12 text-center text-sm text-[#64748B]">No Seetu members found.</div>
        ) : (
          <table className="data-table w-full">
            <thead>
              <tr>
                <th className="w-[20%]">Member</th>
                <th className="w-[13%]">Phone</th>
                <th className="w-[21%]">Address &amp; Bank</th>
                <th className="w-[20%]">Enrolled Schemes</th>
                <th className="w-[14%]">Installments</th>
                <th className="w-[12%] text-right pr-6">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF3FA]">
              {members.map((m) => {
                const pct =
                  m.totalInstallments > 0
                    ? Math.round((m.paidCount / m.totalInstallments) * 100)
                    : 0;

                return (
                  <tr key={m.key}>
                    <td className="align-top py-3.5">
                      <p className="font-semibold text-[#0D2459] text-sm">{m.fullName}</p>
                      <p className="text-xs text-[#64748B] mt-0.5 break-all">{m.email}</p>
                    </td>
                    <td className="align-top py-3.5 text-sm text-[#334155] num whitespace-nowrap">
                      {m.phone || "—"}
                    </td>
                    <td className="align-top py-3.5 text-xs text-[#526586]">
                      <p className="line-clamp-2">{m.deliveryAddress || "—"}</p>
                      {m.bankAccountNumber && (
                        <p className="font-mono text-[11px] text-[#64748B] mt-0.5">
                          Bank: {m.bankAccountNumber}
                        </p>
                      )}
                    </td>
                    <td className="align-top py-3.5 text-xs space-y-1">
                      {m.enrollments.map((en) => (
                        <div key={`${en.groupId}-${en.member.id}`}>
                          <Link
                            href={`/admin/seetu/${en.groupId}`}
                            className="font-semibold text-[#1B6CF2] hover:underline"
                          >
                            {en.groupTitle}
                          </Link>
                          <span className="text-[#64748B] ml-1.5">
                            (Month {en.member.tokenNumber}
                            {en.member.wonMonth ? ` · Won M${en.member.wonMonth}` : ""})
                          </span>
                        </div>
                      ))}
                    </td>
                    <td className="align-top py-3.5 text-xs">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-semibold text-[#0D2459] num">
                          {m.paidCount}/{m.totalInstallments} paid
                        </span>
                        <span className="text-[#64748B] num">{pct}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#EEF3FA] overflow-hidden mb-1">
                        <div style={{ width: `${pct}%` }} className="h-full rounded-full bg-emerald-600" />
                      </div>
                      <p className="text-[11px] text-[#64748B] num">
                        Due: {lkr(m.dueAmount)}
                      </p>
                    </td>
                    <td className="align-top py-3.5 text-right pr-6 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelected(m)}
                        className="btn btn-sm btn-secondary text-xs"
                      >
                        Manage Dues
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Member Installments Modal */}
      {selected && (
        <Dialog
          open={!!selected}
          onClose={() => setSelected(null)}
          width="lg"
          title={`${selected.fullName} — Seetu Installments`}
          description={`${selected.email} · ${selected.phone}`}
        >
          <div className="space-y-5">
            {selected.enrollments.map((en) => (
              <div key={`${en.groupId}-${en.member.id}`} className="rounded-xl border border-[#DCE6F5] overflow-hidden">
                <div className="bg-[#F7FAFE] px-4 py-2.5 border-b border-[#DCE6F5] flex items-center justify-between">
                  <div>
                    <p className="font-bold text-sm text-[#0D2459]">{en.groupTitle}</p>
                    <p className="text-xs text-[#64748B]">
                      {en.productName} · Delivery Turn: Month {en.member.tokenNumber}
                    </p>
                  </div>
                  <Link href={`/admin/seetu/${en.groupId}`} className="text-xs font-semibold text-[#1B6CF2] hover:underline">
                    Open Scheme →
                  </Link>
                </div>
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#EEF3FA] text-[#64748B]">
                      <th className="py-2 px-4">Month</th>
                      <th className="py-2 px-4">Due Date</th>
                      <th className="py-2 px-4">Amount</th>
                      <th className="py-2 px-4">Status</th>
                      <th className="py-2 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF3FA]">
                    {(en.member.installments || []).map((inst) => (
                      <tr key={inst.id}>
                        <td className="py-2 px-4 font-semibold text-[#0D2459]">Month {inst.monthNumber}</td>
                        <td className="py-2 px-4 text-[#64748B]">
                          {inst.dueDate ? formatDate(inst.dueDate) : "—"}
                        </td>
                        <td className="py-2 px-4 font-semibold num text-[#0D2459]">{lkr(inst.amount)}</td>
                        <td className="py-2 px-4 font-semibold">
                          <span className={inst.status === "PAID" ? "text-emerald-700" : "text-amber-700"}>
                            {inst.status}
                          </span>
                        </td>
                        <td className="py-2 px-4 text-right">
                          {inst.status !== "PAID" ? (
                            <button
                              type="button"
                              disabled={busyInstallmentId === inst.id}
                              onClick={() => handleRecordCash(inst.id)}
                              className="btn btn-sm btn-primary text-[11px]"
                            >
                              {busyInstallmentId === inst.id ? "Saving…" : "Pay Cash"}
                            </button>
                          ) : (
                            <span className="text-[#94A3B8]">Paid</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        </Dialog>
      )}
    </>
  );
}
