"use client";

import { useState } from "react";
import { 
  Check, 
  Key, 
  Lock, 
  Mail, 
  Plus, 
  Shield, 
  ShieldAlert, 
  ShieldCheck, 
  Trash2, 
  UserCheck 
} from "lucide-react";
import { formatDate } from "@/lib/format";
import { PageHeader, Tabs } from "@/components/console/ConsoleShell";
import { Dialog } from "@/components/ui/Dialog";
import { StatusMark } from "@/components/ui/StatusMark";

interface StaffMember {
  id: number;
  name: string;
  email: string;
  role: "SUPER_ADMIN" | "CATALOG_MANAGER" | "FINANCE_ADMIN" | "SUPPORT_AGENT";
  status: "ACTIVE" | "SUSPENDED";
  lastLogin: string;
  twoFactorEnabled: boolean;
}

interface RoleDefinition {
  code: string;
  name: string;
  description: string;
  permissions: string[];
}

export default function AdminStaffPage() {
  const [tab, setTab] = useState<"STAFF" | "ROLES" | "AUDIT">("STAFF");
  const [addingStaff, setAddingStaff] = useState(false);

  const [staffList, setStaffList] = useState<StaffMember[]>([
    { id: 1, name: "Jawahar (Super Admin)", email: "admin@hashnate.com", role: "SUPER_ADMIN", status: "ACTIVE", lastLogin: "Just now", twoFactorEnabled: true },
    { id: 2, name: "Sneha Murugan", email: "sneha.catalog@hashnate.com", role: "CATALOG_MANAGER", status: "ACTIVE", lastLogin: "2 hours ago", twoFactorEnabled: true },
    { id: 3, name: "Venkatesh Raman", email: "venkat.finance@hashnate.com", role: "FINANCE_ADMIN", status: "ACTIVE", lastLogin: "Yesterday 04:15 PM", twoFactorEnabled: true },
    { id: 4, name: "Kavitha Balan", email: "kavitha.support@hashnate.com", role: "SUPPORT_AGENT", status: "ACTIVE", lastLogin: "3 days ago", twoFactorEnabled: false },
  ]);

  const roles: RoleDefinition[] = [
    { code: "SUPER_ADMIN", name: "Super Administrator", description: "Full unrestricted access to all marketplace systems, payouts, settings, and team roles.", permissions: ["ALL_PERMISSIONS", "FINANCE_APPROVE", "PAYOUT_TRANSFER", "DELETE_RESOURCES", "MANAGE_STAFF"] },
    { code: "CATALOG_MANAGER", name: "Catalog & Product Moderator", description: "Reviews, approves, and rejects seller products and monitors category taxonomy.", permissions: ["READ_PRODUCTS", "APPROVE_PRODUCTS", "REJECT_PRODUCTS", "MANAGE_CATEGORIES"] },
    { code: "FINANCE_ADMIN", name: "Finance & Accounts Officer", description: "Audits seller earnings, approves weekly settlements, and reconciles tax records.", permissions: ["VIEW_FINANCE", "GENERATE_STATEMENTS", "APPROVE_PAYOUTS", "EXPORT_TAX_REPORTS"] },
    { code: "SUPPORT_AGENT", name: "Customer & Seller Support", description: "Handles dispute mediation, customer queries, and merchant onboarding tickets.", permissions: ["VIEW_DISPUTES", "RESOLVE_DISPUTES", "RESPOND_TICKETS", "VIEW_ORDERS"] },
  ];

  // New staff form state
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newRole, setNewRole] = useState<StaffMember["role"]>("SUPPORT_AGENT");

  const handleAddStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim()) return;

    const newStaff: StaffMember = {
      id: Date.now(),
      name: newName.trim(),
      email: newEmail.trim(),
      role: newRole,
      status: "ACTIVE",
      lastLogin: "Never",
      twoFactorEnabled: false,
    };

    setStaffList((prev) => [...prev, newStaff]);
    setAddingStaff(false);
    setNewName("");
    setNewEmail("");
  };

  const toggleStaffStatus = (id: number) => {
    setStaffList((prev) =>
      prev.map((s) => {
        if (s.id === id && s.role !== "SUPER_ADMIN") {
          return { ...s, status: s.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE" };
        }
        return s;
      })
    );
  };

  return (
    <>
      <PageHeader
        title="Staff & Role Management (RBAC)"
        description="Role-based access control (RBAC): assign fine-grained permissions, administer internal admin accounts, and enforce two-factor security."
        actions={
          <button onClick={() => setAddingStaff(true)} className="btn btn-primary font-bold flex items-center gap-2">
            <Plus className="w-4 h-4" /> Add Staff Member
          </button>
        }
      />

      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { id: "STAFF", label: "Admin Staff Directory", count: staffList.length },
          { id: "ROLES", label: "RBAC Roles & Permissions", count: roles.length },
          { id: "AUDIT", label: "Admin Activity Audit Logs" },
        ]}
      />

      {tab === "STAFF" && (
        <div className="card overflow-hidden">
          <table className="w-full text-left border-collapse text-[14px]">
            <thead>
              <tr className="border-b border-line bg-tile/40 text-[12px] uppercase font-bold text-ink-3">
                <th className="py-3 px-4">Staff Member</th>
                <th className="py-3 px-4">Role Title</th>
                <th className="py-3 px-4">2FA Security</th>
                <th className="py-3 px-4">Last Login</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {staffList.map((s) => (
                <tr key={s.id} className="hover:bg-paper/40">
                  <td className="py-3.5 px-4">
                    <p className="font-bold text-ink">{s.name}</p>
                    <p className="text-xs text-ink-3 mt-0.5">{s.email}</p>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-tile text-ink border border-line">
                      {s.role.replace("_", " ")}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-xs font-semibold">
                    {s.twoFactorEnabled ? (
                      <span className="text-emerald-700 flex items-center gap-1 font-bold">
                        <Check className="w-3.5 h-3.5" /> Enforced
                      </span>
                    ) : (
                      <span className="text-amber-700">Optional</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-ink-3">
                    {s.lastLogin}
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusMark tone={s.status === "ACTIVE" ? "positive" : "critical"}>
                      {s.status}
                    </StatusMark>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    {s.role !== "SUPER_ADMIN" && (
                      <button
                        onClick={() => toggleStaffStatus(s.id)}
                        className={`btn btn-sm ${
                          s.status === "ACTIVE"
                            ? "btn-secondary text-negative"
                            : "btn-secondary text-positive"
                        }`}
                      >
                        {s.status === "ACTIVE" ? "Suspend" : "Activate"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "ROLES" && (
        <div className="grid gap-4 sm:grid-cols-2">
          {roles.map((r) => (
            <div key={r.code} className="card p-5 space-y-3 border">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-brand" />
                <h4 className="font-bold text-ink text-base">{r.name}</h4>
              </div>
              <p className="text-xs text-ink-2">{r.description}</p>
              <div className="border-t border-line pt-2.5">
                <span className="text-[11px] font-bold text-ink-3 uppercase block mb-1.5">Permitted Actions:</span>
                <div className="flex flex-wrap gap-1.5">
                  {r.permissions.map((p) => (
                    <span key={p} className="text-[10px] font-mono font-bold bg-tile text-ink px-1.5 py-0.5 rounded border border-line">
                      {p}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "AUDIT" && (
        <div className="card p-5 space-y-3">
          <h3 className="font-bold text-ink text-sm uppercase tracking-wider">Security & Moderation Log</h3>
          <div className="divide-y divide-line text-xs font-mono">
            <div className="py-2.5 flex justify-between text-ink-2">
              <span>[2026-11-04 12:45] Jawahar updated product #18 (Samsung S26 Ultra)</span>
              <span className="text-positive font-bold">SUCCESS</span>
            </div>
            <div className="py-2.5 flex justify-between text-ink-2">
              <span>[2026-11-03 16:30] Sneha Murugan approved seller application #1 (ProLens Studio)</span>
              <span className="text-positive font-bold">SUCCESS</span>
            </div>
            <div className="py-2.5 flex justify-between text-ink-2">
              <span>[2026-11-02 11:20] Venkatesh Raman disbursed NEFT payout #904 (Rs. 35,400)</span>
              <span className="text-positive font-bold">SUCCESS</span>
            </div>
          </div>
        </div>
      )}

      {/* Add Staff Modal */}
      {addingStaff && (
        <Dialog
          open
          onClose={() => setAddingStaff(false)}
          title="Create Staff Admin Account"
          description="Provision access credentials for internal team members."
          width="md"
          footer={
            <div className="flex justify-end gap-2 w-full">
              <button type="button" onClick={() => setAddingStaff(false)} className="btn btn-secondary">
                Cancel
              </button>
              <button form="staff-form" type="submit" className="btn btn-primary font-bold">
                Provision Account
              </button>
            </div>
          }
        >
          <form id="staff-form" onSubmit={handleAddStaff} className="space-y-4 text-left">
            <div>
              <label className="label">Full Name</label>
              <input
                required
                placeholder="e.g. Anand Sharma"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="input"
              />
            </div>

            <div>
              <label className="label">Work Email</label>
              <input
                type="email"
                required
                placeholder="e.g. anand@hashnate.com"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className="input"
              />
            </div>

            <div>
              <label className="label">Assigned Role</label>
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as any)}
                className="input font-semibold"
              >
                <option value="CATALOG_MANAGER">Catalog & Product Moderator</option>
                <option value="FINANCE_ADMIN">Finance & Accounts Officer</option>
                <option value="SUPPORT_AGENT">Customer & Seller Support Specialist</option>
                <option value="SUPER_ADMIN">Super Administrator (Full Access)</option>
              </select>
            </div>
          </form>
        </Dialog>
      )}
    </>
  );
}
