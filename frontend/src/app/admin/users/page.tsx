"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, Search } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { useAdmin } from "@/lib/console-state";
import { formatDate, lkr } from "@/lib/format";
import { ActionError, PageHeader } from "@/components/console/ConsoleShell";

interface SystemUser {
  id: number;
  email: string;
  fullName: string;
  phoneNumber?: string;
  active: boolean;
  roles: string[];
  vendorId?: number | null;
  createdAt?: string;
}

type UserFilter = "ALL" | "CUSTOMER" | "VENDOR" | "STAFF";

function classifyRole(roles: string[] | undefined): "STAFF" | "VENDOR" | "CUSTOMER" {
  const r = roles ?? [];
  if (r.includes("ROLE_ADMIN") || r.includes("ROLE_FINANCE") || r.includes("ROLE_SUPPORT_OPS")) {
    return "STAFF";
  }
  if (r.includes("ROLE_VENDOR_OWNER") || r.includes("ROLE_VENDOR_STAFF")) {
    return "VENDOR";
  }
  return "CUSTOMER";
}

function roleLabel(roles: string[] | undefined): string {
  const r = roles ?? [];
  if (r.includes("ROLE_ADMIN")) return "Super Admin";
  if (r.includes("ROLE_FINANCE")) return "Finance Officer";
  if (r.includes("ROLE_SUPPORT_OPS")) return "Support & Ops";
  if (r.includes("ROLE_VENDOR_OWNER")) return "Seller Owner";
  if (r.includes("ROLE_VENDOR_STAFF")) return "Seller Staff";
  return "Customer";
}

export default function AdminSystemUsersPage() {
  const { stores, storeName } = useAdmin();
  const [users, setUsers] = useState<SystemUser[]>([]);
  const [metrics, setMetrics] = useState<Record<number, { orderCount: number; lifetimeSpend: number }>>({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [filter, setFilter] = useState<UserFilter>("ALL");
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [usersRes, metricsRes] = await Promise.all([
        api.allUsers(),
        api.customerOrderMetrics().catch(() => ({})),
      ]);
      const list: SystemUser[] = Array.isArray(usersRes) ? usersRes : usersRes?.data || [];
      setUsers(list);
      setMetrics(metricsRes && typeof metricsRes === "object" ? metricsRes : {});
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleToggleStatus = async (u: SystemUser) => {
    setBusyId(u.id);
    setError(null);
    try {
      await api.setUserStatus(u.id, !u.active);
      setNotice(`${u.fullName} is now ${!u.active ? "Active" : "Suspended"}.`);
      await loadData();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusyId(null);
    }
  };

  const counts = useMemo(() => {
    return {
      ALL: users.length,
      CUSTOMER: users.filter((u) => classifyRole(u.roles) === "CUSTOMER").length,
      VENDOR: users.filter((u) => classifyRole(u.roles) === "VENDOR").length,
      STAFF: users.filter((u) => classifyRole(u.roles) === "STAFF").length,
    };
  }, [users]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      if (filter !== "ALL" && classifyRole(u.roles) !== filter) return false;
      if (!q) return true;
      return (
        u.fullName?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        (u.phoneNumber || "").toLowerCase().includes(q)
      );
    });
  }, [users, filter, query]);

  const adminCount = useMemo(
    () => users.filter((u) => u.roles?.includes("ROLE_ADMIN")).length,
    [users]
  );

  return (
    <>
      <PageHeader
        title="System Users"
        actions={
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="btn btn-secondary font-semibold flex items-center gap-1.5"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        }
      />

      {/* Filter tabs + search */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DCE6F5] mb-6 pb-2">
        <div className="flex flex-wrap gap-1">
          {(
            [
              { id: "ALL", label: "All Users" },
              { id: "CUSTOMER", label: "Buyers" },
              { id: "VENDOR", label: "Seller Owners" },
              { id: "STAFF", label: "Internal Staff" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilter(t.id)}
              className={`px-3.5 py-2 text-sm font-semibold border-b-2 transition-colors ${
                filter === t.id
                  ? "border-[#1B6CF2] text-[#0D2459]"
                  : "border-transparent text-[#64748B] hover:text-[#0D2459]"
              }`}
            >
              {t.label} ({counts[t.id]})
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, email, or phone…"
            className="input !h-9 !pl-9 text-sm"
          />
        </div>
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
          <div className="p-10 text-center text-sm text-[#64748B]">Loading system users…</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-[#64748B]">No users match your filter.</div>
        ) : (
          <table className="data-table w-full">
            <thead>
              <tr>
                <th className="w-[22%]">User</th>
                <th className="w-[14%]">Phone</th>
                <th className="w-[14%]">Role</th>
                <th className="w-[22%]">Store / Activity</th>
                <th className="w-[10%]">Joined</th>
                <th className="w-[8%]">Status</th>
                <th className="w-[10%] text-right pr-6">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF3FA]">
              {filtered.map((u) => {
                const kind = classifyRole(u.roles);
                const m = metrics[u.id] ?? { orderCount: 0, lifetimeSpend: 0 };
                const linkedStore = u.vendorId ? stores.find((s) => s.id === u.vendorId) : null;
                const isPrimaryAdmin = u.roles?.includes("ROLE_ADMIN") && adminCount <= 1;

                return (
                  <tr key={u.id}>
                    <td className="py-3.5">
                      <p className="font-semibold text-[#0D2459] text-sm">{u.fullName}</p>
                      <p className="text-xs text-[#64748B] mt-0.5 break-all">{u.email}</p>
                    </td>
                    <td className="py-3.5 text-sm text-[#334155] num whitespace-nowrap">
                      {u.phoneNumber || "—"}
                    </td>
                    <td className="py-3.5 text-xs font-semibold text-[#2D4E8A]">
                      {roleLabel(u.roles)}
                    </td>
                    <td className="py-3.5 text-xs text-[#526586]">
                      {kind === "VENDOR" ? (
                        <span className="font-semibold text-[#0D2459]">
                          {linkedStore ? linkedStore.storeName : u.vendorId ? storeName(u.vendorId) : "Seller Account"}
                        </span>
                      ) : kind === "STAFF" ? (
                        <span>Internal Console Access</span>
                      ) : (
                        <span className="num">
                          {m.orderCount} {m.orderCount === 1 ? "order" : "orders"} · {lkr(m.lifetimeSpend)}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 text-xs text-[#64748B] whitespace-nowrap">
                      {u.createdAt ? formatDate(u.createdAt) : "—"}
                    </td>
                    <td className="py-3.5 text-xs font-bold">
                      <span className={u.active ? "text-emerald-700" : "text-red-600"}>
                        {u.active ? "Active" : "Suspended"}
                      </span>
                    </td>
                    <td className="py-3.5 text-right pr-6 whitespace-nowrap">
                      {isPrimaryAdmin ? (
                        <span className="text-xs text-[#94A3B8]">Primary</span>
                      ) : (
                        <button
                          type="button"
                          disabled={busyId === u.id}
                          onClick={() => handleToggleStatus(u)}
                          className={`btn btn-sm text-xs ${u.active ? "btn-secondary" : "btn-primary"}`}
                        >
                          {u.active ? "Suspend" : "Activate"}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
