"use client";

import { useMemo, useState } from "react";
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
  Users 
} from "lucide-react";
import { lkr, formatDate } from "@/lib/format";
import { PageHeader, Tabs } from "@/components/console/ConsoleShell";
import { Dialog } from "@/components/ui/Dialog";
import { StatusMark } from "@/components/ui/StatusMark";

interface Customer {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  pincode: string;
  address: string;
  totalOrders: number;
  totalSpent: number;
  status: "ACTIVE" | "BLOCKED";
  joinedAt: string;
  lastOrderAt: string;
  complaintsCount: number;
}

const INITIAL_CUSTOMERS: Customer[] = [
  {
    id: 101,
    fullName: "Karthik Rajan",
    email: "karthik.rajan@example.com",
    phone: "+91 98401 23456",
    city: "Chennai",
    state: "Tamil Nadu",
    pincode: "600040",
    address: "42, Anna Nagar West Extension, Near Metro Station",
    totalOrders: 6,
    totalSpent: 48999,
    status: "ACTIVE",
    joinedAt: "2026-08-12T10:30:00Z",
    lastOrderAt: "2026-11-03T15:20:00Z",
    complaintsCount: 0,
  },
  {
    id: 102,
    fullName: "Priya Sundaram",
    email: "priya.s@example.com",
    phone: "+91 98840 98765",
    city: "Coimbatore",
    state: "Tamil Nadu",
    pincode: "641004",
    address: "Plot 18, Race Course Road, Avinashi Main Road",
    totalOrders: 4,
    totalSpent: 22450,
    status: "ACTIVE",
    joinedAt: "2026-09-01T08:15:00Z",
    lastOrderAt: "2026-11-01T12:00:00Z",
    complaintsCount: 0,
  },
  {
    id: 103,
    fullName: "Anand Verma",
    email: "anand.verma@example.com",
    phone: "+91 97909 11223",
    city: "Bengaluru",
    state: "Karnataka",
    pincode: "560034",
    address: "Flat 402, Green Palms, Koramangala 4th Block",
    totalOrders: 8,
    totalSpent: 64200,
    status: "ACTIVE",
    joinedAt: "2026-07-20T14:40:00Z",
    lastOrderAt: "2026-11-02T19:30:00Z",
    complaintsCount: 1,
  },
  {
    id: 104,
    fullName: "Rajesh Kumar",
    email: "rajesh.fakebuyer@example.com",
    phone: "+91 90030 55443",
    city: "Madurai",
    state: "Tamil Nadu",
    pincode: "625020",
    address: "12, Bypass Road, Ponmeni",
    totalOrders: 2,
    totalSpent: 3500,
    status: "BLOCKED",
    joinedAt: "2026-10-15T11:00:00Z",
    lastOrderAt: "2026-10-18T10:00:00Z",
    complaintsCount: 3,
  },
  {
    id: 105,
    fullName: "Divya Meenakshi",
    email: "divya.m@example.com",
    phone: "+91 94440 67890",
    city: "Tiruchirappalli",
    state: "Tamil Nadu",
    pincode: "620018",
    address: "7A, Thillai Nagar 11th Cross",
    totalOrders: 3,
    totalSpent: 14800,
    status: "ACTIVE",
    joinedAt: "2026-10-01T09:20:00Z",
    lastOrderAt: "2026-10-29T16:45:00Z",
    complaintsCount: 0,
  }
];

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>(INITIAL_CUSTOMERS);
  const [tab, setTab] = useState<"ALL" | "ACTIVE" | "BLOCKED" | "COMPLAINTS">("ALL");
  const [search, setSearch] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);

  const toggleStatus = (id: number) => {
    setCustomers((prev) =>
      prev.map((c) => {
        if (c.id === id) {
          const next = c.status === "ACTIVE" ? "BLOCKED" : "ACTIVE";
          return { ...c, status: next };
        }
        return c;
      })
    );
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
        c.city.toLowerCase().includes(q);

      return matchTab && matchSearch;
    });
  }, [customers, tab, search]);

  const counts = useMemo(() => ({
    all: customers.length,
    active: customers.filter((c) => c.status === "ACTIVE").length,
    blocked: customers.filter((c) => c.status === "BLOCKED").length,
    complaints: customers.filter((c) => c.complaintsCount > 0).length,
  }), [customers]);

  const exportCSV = () => {
    const headers = "Customer ID,Full Name,Email,Phone,City,State,Total Orders,Total Spent (INR),Status,Joined Date\n";
    const rows = filtered.map((c) => 
      `${c.id},"${c.fullName}",${c.email},${c.phone},${c.city},${c.state},${c.totalOrders},${c.totalSpent},${c.status},${formatDate(c.joinedAt)}`
    ).join("\n");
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
        description="View registered buyers, monitor lifetime spend, inspect delivery addresses, and manage account statuses."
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
            placeholder="Search by customer name, email, phone or city…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-10"
          />
        </div>
      </div>

      {/* Customers Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[14px]">
            <thead>
              <tr className="border-b border-line bg-tile/40 text-[12px] uppercase font-bold text-ink-3 tracking-wider">
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Contact Info</th>
                <th className="py-3 px-4">Location</th>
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
                    No customers found matching your criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-paper/50 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <span className="w-9 h-9 rounded-full bg-brand-tint text-brand-ink font-bold flex items-center justify-center text-sm">
                          {c.fullName.charAt(0)}
                        </span>
                        <div>
                          <p className="font-semibold text-ink">{c.fullName}</p>
                          <span className="text-[12px] text-ink-3">Member since {formatDate(c.joinedAt)}</span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-ink-2">
                      <div className="flex items-center gap-1.5 text-xs">
                        <Mail className="w-3.5 h-3.5 text-ink-3 shrink-0" />
                        <span className="truncate max-w-[180px]">{c.email}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-ink-3 mt-1">
                        <Phone className="w-3.5 h-3.5 text-ink-3 shrink-0" />
                        <span>{c.phone}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-ink-2 whitespace-nowrap">
                      {c.city}, {c.state}
                      <span className="block text-[11px] text-ink-3">{c.pincode}</span>
                    </td>
                    <td className="py-3.5 px-4 num font-bold text-ink whitespace-nowrap">
                      {c.totalOrders} orders
                    </td>
                    <td className="py-3.5 px-4 num font-black text-ink whitespace-nowrap">
                      {lkr(c.totalSpent)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusMark tone={c.status === "ACTIVE" ? "positive" : "critical"}>
                        {c.status}
                      </StatusMark>
                    </td>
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
                          onClick={() => toggleStatus(c.id)}
                          className={`btn btn-sm ${
                            c.status === "ACTIVE"
                              ? "btn-secondary text-negative hover:bg-negative/10"
                              : "btn-secondary text-positive hover:bg-positive/10"
                          }`}
                        >
                          {c.status === "ACTIVE" ? "Block" : "Activate"}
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
                onClick={() => {
                  toggleStatus(selectedCustomer.id);
                  setSelectedCustomer((prev) => prev ? { ...prev, status: prev.status === "ACTIVE" ? "BLOCKED" : "ACTIVE" } : null);
                }}
                className={`btn ${selectedCustomer.status === "ACTIVE" ? "btn-secondary text-negative" : "btn-primary font-bold"}`}
              >
                {selectedCustomer.status === "ACTIVE" ? "Suspend Account" : "Reactivate Account"}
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
                <span className="font-black text-ink num mt-0.5 inline-block text-lg">{selectedCustomer.totalOrders}</span>
              </div>
              <div>
                <span className="text-[11px] font-bold text-ink-3 uppercase block">Lifetime Value</span>
                <span className="font-black text-brand num mt-0.5 inline-block text-lg">{lkr(selectedCustomer.totalSpent)}</span>
              </div>
              <div>
                <span className="text-[11px] font-bold text-ink-3 uppercase block">Inquiries / Complaints</span>
                <span className="font-bold text-ink num mt-0.5 inline-block">{selectedCustomer.complaintsCount} logged</span>
              </div>
            </div>

            <div className="border border-line rounded-xl p-4 bg-white space-y-3">
              <h4 className="text-[13px] font-bold uppercase tracking-wider text-ink flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-brand" /> Default Shipping Address
              </h4>
              <p className="text-[14px] text-ink-2 leading-relaxed bg-paper/40 p-3 rounded-lg border border-line">
                {selectedCustomer.address}, {selectedCustomer.city}, {selectedCustomer.state} - {selectedCustomer.pincode}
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
