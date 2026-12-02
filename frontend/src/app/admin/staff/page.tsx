"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, RefreshCw } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { ActionError, PageHeader } from "@/components/console/ConsoleShell";
import { Dialog } from "@/components/ui/Dialog";

type StaffRole = "ROLE_ADMIN" | "ROLE_FINANCE" | "ROLE_SUPPORT_OPS";

interface StaffUser {
  id: number;
  email: string;
  fullName: string;
  phoneNumber?: string;
  active: boolean;
  roles: string[];
  createdAt?: string;
}

const ROLE_META: Record<
  StaffRole,
  { label: string; summary: string; access: string[] }
> = {
  ROLE_ADMIN: {
    label: "Super Admin",
    summary: "Full administrative access across sellers, catalog, orders, payouts, settings, and staff accounts.",
    access: [
      "Approve & suspend sellers",
      "Moderate & edit all products",
      "Manage payouts, disputes & Seetu",
      "Configure system settings & staff roles",
    ],
  },
  ROLE_FINANCE: {
    label: "Finance Officer",
    summary: "Manages platform accounting, seller commission rates, payout approvals, and bank disbursements.",
    access: [
      "View Finance & Accounting ledger",
      "Approve seller payout statements",
      "Record bank transfers & export CSV",
      "Audit platform commission yields",
    ],
  },
  ROLE_SUPPORT_OPS: {
    label: "Support & Operations",
    summary: "Handles daily order routing, shipping & logistics, customer inquiries, and dispute resolution.",
    access: [
      "Route & track customer orders",
      "Resolve buyer-seller disputes",
      "Assist customers & verify deliveries",
      "Monitor courier consignments",
    ],
  },
};

function primaryRole(roles: string[] | undefined): StaffRole {
  if (!roles || roles.length === 0) return "ROLE_SUPPORT_OPS";
  if (roles.includes("ROLE_ADMIN")) return "ROLE_ADMIN";
  if (roles.includes("ROLE_FINANCE")) return "ROLE_FINANCE";
  return "ROLE_SUPPORT_OPS";
}

export default function AdminStaffPage() {
  const [tab, setTab] = useState<"STAFF" | "ROLES">("STAFF");
  const [staffList, setStaffList] = useState<StaffUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [adding, setAdding] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<StaffRole>("ROLE_SUPPORT_OPS");
  const [creating, setCreating] = useState(false);

  const loadStaff = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.staff();
      const rows: StaffUser[] = Array.isArray(res) ? res : res?.data || [];
      setStaffList(rows);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStaff();
  }, [loadStaff]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || password.length < 6) {
      setError("Name, valid email, and a password (min 6 characters) are required.");
      return;
    }
    setCreating(true);
    setError(null);
    try {
      const created = await api.createStaff({
        fullName: fullName.trim(),
        email: email.trim(),
        phoneNumber: phoneNumber.trim(),
        password,
        role,
      });
      setAdding(false);
      setFullName("");
      setEmail("");
      setPhoneNumber("");
      setPassword("");
      setRole("ROLE_SUPPORT_OPS");
      setNotice(`Staff account created for ${created?.fullName || email.trim()} (${ROLE_META[role].label}). They can now sign in.`);
      await loadStaff();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setCreating(false);
    }
  };

  const handleRoleChange = async (user: StaffUser, nextRole: StaffRole) => {
    setBusyId(user.id);
    setError(null);
    try {
      await api.setUserRole(user.id, nextRole);
      setNotice(`Updated ${user.fullName}'s role to ${ROLE_META[nextRole].label}.`);
      await loadStaff();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleStatus = async (user: StaffUser) => {
    setBusyId(user.id);
    setError(null);
    try {
      await api.setUserStatus(user.id, !user.active);
      setNotice(`${user.fullName} is now ${!user.active ? "Active" : "Suspended"}.`);
      await loadStaff();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusyId(null);
    }
  };

  const adminCount = staffList.filter((u) => primaryRole(u.roles) === "ROLE_ADMIN").length;

  return (
    <>
      <PageHeader
        title="Staff & Role Management"
        description="Manage internal team accounts, assign marketplace roles, and control console access."
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadStaff}
              disabled={loading}
              className="btn btn-secondary font-semibold flex items-center gap-1.5"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="btn btn-primary font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Add Staff Member</span>
            </button>
          </div>
        }
      />

      {/* Clean underline tabs */}
      <div className="flex gap-1 border-b border-[#DCE6F5] mb-6">
        <button
          type="button"
          onClick={() => setTab("STAFF")}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
            tab === "STAFF"
              ? "border-[#1B6CF2] text-[#0D2459]"
              : "border-transparent text-[#64748B] hover:text-[#0D2459]"
          }`}
        >
          Staff Directory ({staffList.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("ROLES")}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
            tab === "ROLES"
              ? "border-[#1B6CF2] text-[#0D2459]"
              : "border-transparent text-[#64748B] hover:text-[#0D2459]"
          }`}
        >
          Roles &amp; Permissions (3)
        </button>
      </div>

      {notice && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {notice}
        </div>
      )}
      <div className="mb-4">
        <ActionError message={error} />
      </div>

      {tab === "STAFF" ? (
        <div className="rounded-xl border border-[#DCE6F5] bg-white overflow-x-auto">
          {loading ? (
            <div className="p-10 text-center text-sm text-[#64748B]">Loading staff accounts…</div>
          ) : staffList.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-sm font-semibold text-[#0D2459]">No staff accounts found</p>
              <p className="text-xs text-[#64748B] mt-1">Create an admin, finance, or support account to get started.</p>
              <button type="button" onClick={() => setAdding(true)} className="btn btn-primary text-xs mt-4">
                Add Staff Member
              </button>
            </div>
          ) : (
            <table className="data-table w-full">
              <thead>
                <tr>
                  <th className="w-[24%]">Name</th>
                  <th className="w-[22%]">Email</th>
                  <th className="w-[14%]">Phone</th>
                  <th className="w-[16%]">Assigned Role</th>
                  <th className="w-[10%]">Joined</th>
                  <th className="w-[7%]">Status</th>
                  <th className="w-[7%] text-right pr-6">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3FA]">
                {staffList.map((u) => {
                  const currentRole = primaryRole(u.roles);
                  const isLastAdmin = currentRole === "ROLE_ADMIN" && adminCount <= 1;

                  return (
                    <tr key={u.id}>
                      <td className="py-3.5 font-semibold text-[#0D2459] text-sm">{u.fullName}</td>
                      <td className="py-3.5 text-sm text-[#334155]">{u.email}</td>
                      <td className="py-3.5 text-sm text-[#64748B] num">{u.phoneNumber || "—"}</td>
                      <td className="py-3.5">
                        <select
                          aria-label={`Role for ${u.fullName}`}
                          value={currentRole}
                          disabled={busyId === u.id || isLastAdmin}
                          onChange={(e) => handleRoleChange(u, e.target.value as StaffRole)}
                          className="input !h-8 !py-1 !px-2.5 text-xs font-semibold max-w-[170px]"
                        >
                          <option value="ROLE_ADMIN">Super Admin</option>
                          <option value="ROLE_FINANCE">Finance Officer</option>
                          <option value="ROLE_SUPPORT_OPS">Support &amp; Ops</option>
                        </select>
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
                        {isLastAdmin ? (
                          <span className="text-xs text-[#94A3B8]">Primary</span>
                        ) : (
                          <button
                            type="button"
                            disabled={busyId === u.id}
                            onClick={() => handleToggleStatus(u)}
                            className={`btn btn-sm text-xs ${
                              u.active ? "btn-secondary" : "btn-primary"
                            }`}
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
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          {(Object.keys(ROLE_META) as StaffRole[]).map((code) => {
            const meta = ROLE_META[code];
            const memberCount = staffList.filter((u) => primaryRole(u.roles) === code).length;
            return (
              <div key={code} className="rounded-xl border border-[#DCE6F5] bg-white p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <h3 className="text-base font-bold text-[#0D2459]">{meta.label}</h3>
                    <span className="text-xs font-semibold text-[#64748B]">
                      {memberCount} {memberCount === 1 ? "member" : "members"}
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B] leading-relaxed mb-4">{meta.summary}</p>
                  <ul className="space-y-1.5 text-xs text-[#334155]">
                    {meta.access.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span className="text-[#1B6CF2] font-bold">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <p className="mt-5 pt-3 border-t border-[#EEF3FA] font-mono text-[11px] text-[#94A3B8]">
                  {code}
                </p>
              </div>
            );
          })}
        </div>
      )}

      <Dialog
        open={adding}
        onClose={() => setAdding(false)}
        width="md"
        title="Add Staff Member"
        description="Creates a real login account in the system with the selected role."
        footer={
          <>
            <button type="button" onClick={() => setAdding(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" form="add-staff-form" disabled={creating} className="btn btn-primary">
              {creating ? "Creating…" : "Create Account"}
            </button>
          </>
        }
      >
        <form id="add-staff-form" onSubmit={handleCreate} className="space-y-4">
          <div>
            <label htmlFor="staff-name" className="label">Full Name</label>
            <input
              id="staff-name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Mohamed Faris"
              className="input"
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="staff-email" className="label">Email Address</label>
              <input
                id="staff-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="staff@company.com"
                className="input"
              />
            </div>
            <div>
              <label htmlFor="staff-phone" className="label">Phone Number</label>
              <input
                id="staff-phone"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="+94 77 123 4567"
                className="input"
              />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="staff-password" className="label">Initial Password</label>
              <input
                id="staff-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="input"
              />
            </div>
            <div>
              <label htmlFor="staff-role" className="label">Assign Role</label>
              <select
                id="staff-role"
                value={role}
                onChange={(e) => setRole(e.target.value as StaffRole)}
                className="input"
              >
                <option value="ROLE_SUPPORT_OPS">Support &amp; Operations</option>
                <option value="ROLE_FINANCE">Finance Officer</option>
                <option value="ROLE_ADMIN">Super Admin</option>
              </select>
            </div>
          </div>
        </form>
      </Dialog>
    </>
  );
}
