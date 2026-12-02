"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Ban,
  CheckCircle2,
  Download,
  Eye,
  Mail,
  MapPin,
  Phone,
  Search,
  ShoppingBag,
  UserCheck,
  Users,
} from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { useAdmin } from "@/lib/console-state";
import { formatDate, lkr } from "@/lib/format";
import { ActionError, LoadState, PageHeader, Tabs } from "@/components/console/ConsoleShell";
import { Dialog } from "@/components/ui/Dialog";
import { StatusMark } from "@/components/ui/StatusMark";

interface Customer {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  totalOrders: number;
  totalSpent: number;
  status: "ACTIVE" | "BLOCKED";
  joinedAt: string;
  lastOrderAt?: string;
  complaintsCount: number;
}

export default function AdminCustomersPage() {
  const { disputes } = useAdmin();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [tab, setTab] = useState<"ALL" | "ACTIVE" | "BLOCKED" | "COMPLAINTS">("ALL");
  const [search, setSearch] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [usersRes, metricsRes] = await Promise.all([
        api.customers(),
        api.customerOrderMetrics().catch(() => []),
      ]);

      const rawUsers: any[] = Array.isArray(usersRes) ? usersRes : usersRes?.data || [];
      const rawMetrics: any[] = Array.isArray(metricsRes) ? metricsRes : metricsRes?.data || [];

      // Map metrics by customerId
      const metricsMap = new Map<number, { totalOrders: number; totalSpent: number; lastOrderAt?: string; lastAddress?: string }>();
      for (const m of rawMetrics) {
        metricsMap.set(Number(m.customerId), {
          totalOrders: Number(m.totalOrders || 0),
          totalSpent: Number(m.totalSpent || 0),
          lastOrderAt: m.lastOrderAt,
          lastAddress: m.lastAddress,
        });
      }

      const list: Customer[] = rawUsers.map((u) => {
        const m = metricsMap.get(u.id);
        const complaints = disputes ? disputes.filter((d) => d.customerId === u.id).length : 0;
        return {
          id: u.id,
          fullName: u.fullName || "Customer",
          email: u.email,
          phone: u.phoneNumber || "Not provided",
          address: m?.lastAddress || "No order delivery address registered yet",
          totalOrders: m?.totalOrders || 0,
          totalSpent: m?.totalSpent || 0,
          status: u.active ? "ACTIVE" : "BLOCKED",
          joinedAt: u.createdAt || new Date().toISOString(),
          lastOrderAt: m?.lastOrderAt,
          complaintsCount: complaints,
        };
      });

      setCustomers(list);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [disputes]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const toggleStatus = async (customer: Customer) => {
    setActionBusy(customer.id);
    setActionError(null);
    const newActive = customer.status !== "ACTIVE";
    try {
      await api.setUserStatus(customer.id, newActive);
      setCustomers((prev) =>
        prev.map((c) => (c.id === customer.id ? { ...c, status: newActive ? "ACTIVE" : "BLOCKED" } : c))
      );
      if (selectedCustomer && selectedCustomer.id === customer.id) {
        setSelectedCustomer((prev) => (prev ? { ...prev, status: newActive ? "ACTIVE" : "BLOCKED" } : null));
      }
    } catch (e) {
      setActionError(errorMessage(e));
    } finally {
      setActionBusy(null);
    }
  };

  const filtered = useMemo(() => {
    return customers.filter((c) => {
      const matchTab =
        tab === "ALL" ||
        (tab === "ACTIVE" && c.status === "ACTIVE") ||
        (tab === "BLOCKED" && c.status === "BLOCKED") ||
        (tab === "COMPLAINTS" && c.complaintsCount > 0);

      const q = search.toLowerCase().trim();
      const matchSearch =
        !q ||
        c.fullName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.includes(q) ||
        c.address.toLowerCase().includes(q);

      return matchTab && matchSearch;
    });
  }, [customers, tab, search]);

  const counts = useMemo(
    () => ({
      all: customers.length,
      active: customers.filter((c) => c.status === "ACTIVE").length,
      blocked: customers.filter((c) => c.status === "BLOCKED").length,
      complaints: customers.filter((c) => c.complaintsCount > 0).length,
    }),
    [customers]
  );

  const exportCSV = () => {
    const headers = "Customer ID,Full Name,Email,Phone,Total Orders,Total Spent,Status,Joined Date,Delivery Address\n";
    const rows = filtered
      .map(
        (c) =>
          `${c.id},"${c.fullName}",${c.email},"${c.phone}",${c.totalOrders},${c.totalSpent},${c.status},${formatDate(
            c.joinedAt
          )},"${c.address.replace(/"/g, '""')}"`
      )
      .join("\n");
    const blob = new Blob([headers + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `marketplace_customers_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <>
      <PageHeader
        title="Customer Management"
        description="View registered buyers, monitor lifetime spend across all marketplace stores, inspect delivery addresses, and manage account statuses."
        actions={
          <button onClick={exportCSV} className="btn btn-secondary flex items-center gap-2">
            <Download className="w-4 h-4" /> Export CSV
          </button>
        }
      />

      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { id: "ALL", label: "All Customers", count: counts.all },
          { id: "ACTIVE", label: "Active Buyers", count: counts.active },
          { id: "BLOCKED", label: "Suspended / Blocked", count: counts.blocked },
          { id: "COMPLAINTS", label: "With Inquiries", count: counts.complaints },
        ]}
      />

      {/* Search Bar */}
      <div className="mb-6 flex gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-ink-3 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by customer name, email, phone or delivery address…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-10"
          />
        </div>
      </div>

      <div className="mb-4">
        <ActionError message={actionError} />
      </div>

      {/* Customers Table */}
      <LoadState loading={loading} error={error} onRetry={loadCustomers}>
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[14px]">
              <thead>
                <tr className="border-b border-line bg-tile/40 text-[12px] uppercase font-bold text-ink-3 tracking-wider">
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Contact Info</th>
                  <th className="py-3 px-4">Delivery Address</th>
                  <th className="py-3 px-4">Orders</th>
                  <th className="py-3 px-4">Lifetime Spend</th>
                  <th className="py-3 px-4">Account Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-ink-3">
                      {customers.length === 0
                        ? "No registered customers found in the system."
                        : "No customers found matching your search criteria."}
                    </td>
                  </tr>
                ) : (
                  filtered.map((c) => (
                    <tr key={c.id} className="hover:bg-paper/50 transition-colors">
                      {/* Customer Avatar & Name */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <span className="w-9 h-9 rounded-full bg-brand-tint text-brand-ink font-bold flex items-center justify-center text-sm uppercase">
                            {c.fullName.charAt(0)}
                          </span>
                          <div>
                            <p className="font-semibold text-ink">{c.fullName}</p>
                            <span className="text-[12px] text-ink-3">Member since {formatDate(c.joinedAt)}</span>
                          </div>
                        </div>
                      </td>

                      {/* Contact Info */}
                      <td className="py-3.5 px-4 text-ink-2">
                        <div className="flex items-center gap-1.5 text-xs">
                          <Mail className="w-3.5 h-3.5 text-ink-3 shrink-0" />
                          <span className="truncate max-w-[190px]">{c.email}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-ink-3 mt-1">
                          <Phone className="w-3.5 h-3.5 text-ink-3 shrink-0" />
                          <span>{c.phone}</span>
                        </div>
                      </td>

                      {/* Delivery Address */}
                      <td className="py-3.5 px-4 text-ink-2 max-w-[240px]">
                        <p className="text-xs text-ink-2 line-clamp-2 leading-relaxed" title={c.address}>
                          {c.address}
                        </p>
                      </td>

                      {/* Orders */}
                      <td className="py-3.5 px-4 num font-bold text-ink whitespace-nowrap">
                        {c.totalOrders} {c.totalOrders === 1 ? "order" : "orders"}
                      </td>

                      {/* Lifetime Spend */}
                      <td className="py-3.5 px-4 num font-black text-ink whitespace-nowrap">
                        {lkr(c.totalSpent)}
                      </td>

                      {/* Account Status */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusMark tone={c.status === "ACTIVE" ? "positive" : "critical"}>
                          {c.status}
                        </StatusMark>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedCustomer(c)}
                            className="btn btn-sm btn-ghost p-1.5"
                            title="View Profile & Address"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => toggleStatus(c)}
                            disabled={actionBusy === c.id}
                            className={`btn btn-sm ${
                              c.status === "ACTIVE"
                                ? "btn-secondary text-negative hover:bg-negative/10"
                                : "btn-secondary text-positive hover:bg-positive/10"
                            }`}
                          >
                            {actionBusy === c.id ? "Saving…" : c.status === "ACTIVE" ? "Block" : "Activate"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </LoadState>

      {/* Customer Profile Modal */}
      {selectedCustomer && (
        <Dialog
          open
          onClose={() => setSelectedCustomer(null)}
          title={`Customer Profile · ${selectedCustomer.fullName}`}
          description={`Registered on ${formatDate(selectedCustomer.joinedAt)} · ID #${selectedCustomer.id}`}
          width="lg"
          footer={
            <div className="flex items-center justify-between w-full">
              <button
                onClick={() => toggleStatus(selectedCustomer)}
                disabled={actionBusy === selectedCustomer.id}
                className={`btn ${selectedCustomer.status === "ACTIVE" ? "btn-secondary text-negative" : "btn-primary font-bold"}`}
              >
                {selectedCustomer.status === "ACTIVE" ? "Suspend / Block Account" : "Reactivate Account"}
              </button>
              <button onClick={() => setSelectedCustomer(null)} className="btn btn-secondary">
                Close
              </button>
            </div>
          }
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-tile/50 p-4 rounded-xl border border-line">
              <div>
                <span className="text-[11px] font-bold text-ink-3 uppercase block">Account Status</span>
                <span className="font-bold text-ink mt-0.5 inline-block">
                  <StatusMark tone={selectedCustomer.status === "ACTIVE" ? "positive" : "critical"}>
                    {selectedCustomer.status}
                  </StatusMark>
                </span>
              </div>
              <div>
                <span className="text-[11px] font-bold text-ink-3 uppercase block">Total Orders</span>
                <span className="font-black text-ink num mt-0.5 inline-block text-lg">
                  {selectedCustomer.totalOrders}
                </span>
              </div>
              <div>
                <span className="text-[11px] font-bold text-ink-3 uppercase block">Lifetime Value</span>
                <span className="font-black text-brand num mt-0.5 inline-block text-lg">
                  {lkr(selectedCustomer.totalSpent)}
                </span>
              </div>
              <div>
                <span className="text-[11px] font-bold text-ink-3 uppercase block">Inquiries / Complaints</span>
                <span className="font-bold text-ink num mt-0.5 inline-block">
                  {selectedCustomer.complaintsCount} logged
                </span>
              </div>
            </div>

            <div className="border border-line rounded-xl p-4 bg-white space-y-3">
              <h4 className="text-[13px] font-bold uppercase tracking-wider text-ink flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-brand" /> Delivery Shipping Address
              </h4>
              <p className="text-[14px] text-ink-2 leading-relaxed bg-paper/40 p-3 rounded-lg border border-line font-medium">
                {selectedCustomer.address}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
                <div className="flex items-center gap-2 text-ink-2">
                  <Mail className="w-4 h-4 text-ink-3" />
                  <span>{selectedCustomer.email}</span>
                </div>
                <div className="flex items-center gap-2 text-ink-2">
                  <Phone className="w-4 h-4 text-ink-3" />
                  <span>{selectedCustomer.phone}</span>
                </div>
              </div>
            </div>
          </div>
        </Dialog>
      )}
    </>
  );
}
