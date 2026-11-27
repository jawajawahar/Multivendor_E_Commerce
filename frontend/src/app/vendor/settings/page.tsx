"use client";

import { useEffect, useState } from "react";
import {
  Bell,
  Building,
  CheckCircle2,
  CreditCard,
  KeyRound,
  Lock,
  Save,
  ShieldCheck,
  User,
} from "lucide-react";
import { useSeller } from "@/lib/console-state";
import { LoadState, PageHeader } from "@/components/console/ConsoleShell";

interface VendorSettingsData {
  ownerName: string;
  phone: string;
  email: string;
  businessType: string;
  gstin: string;
  panNumber: string;
  kycStatus: "VERIFIED" | "PENDING_REVIEW";
  bankAccountName: string;
  bankAccountNumber: string;
  bankIfsc: string;
  bankName: string;
  notifyOnNewOrder: boolean;
  notifyOnLowStock: boolean;
  notifyOnPayout: boolean;
}

export default function SettingsPage() {
  const { store, loading, error, reload } = useSeller();
  const [settings, setSettings] = useState<VendorSettingsData>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("vendor_account_settings");
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {}
      }
    }
    return {
      ownerName: "Jawahar S",
      phone: "+91 98400 54321",
      email: "seller@hashnate.com",
      businessType: "Private Limited Company",
      gstin: "33AABCP1234F1Z8",
      panNumber: "AABCP1234F",
      kycStatus: "VERIFIED",
      bankAccountName: "ProLens Studio PVT LTD",
      bankAccountNumber: "00910200001234",
      bankIfsc: "HDFC0000091",
      bankName: "HDFC Bank, Guindy Industrial Branch",
      notifyOnNewOrder: true,
      notifyOnLowStock: true,
      notifyOnPayout: true,
    };
  });

  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    if (typeof window !== "undefined") {
      localStorage.setItem("vendor_account_settings", JSON.stringify(settings));
    }
    setTimeout(() => {
      setSaving(false);
      setSuccessMsg("Merchant account, KYC, and payout bank settings saved successfully!");
      setTimeout(() => setSuccessMsg(null), 3500);
    }, 400);
  };

  return (
    <>
      <PageHeader
        title="Settings, Business KYC & Payout Account"
        description="Manage your verified tax credentials (GSTIN/PAN), payout bank account, security configurations, and operational notification rules."
        actions={
          <button form="settings-form" type="submit" disabled={saving} className="btn btn-primary flex items-center gap-2">
            <Save className="w-4 h-4" />
            <span>{saving ? "Saving…" : "Save Settings"}</span>
          </button>
        }
      />

      {successMsg && (
        <div className="mb-6 rounded-lg border border-positive/30 bg-positive-tint px-5 py-3 font-semibold text-positive flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{successMsg}</span>
        </div>
      )}

      <LoadState loading={loading} error={error} onRetry={reload}>
        <form id="settings-form" onSubmit={handleSave} className="space-y-8">
          {/* KYC & Business Verification Section */}
          <div className="card p-6 border border-line">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-ink flex items-center gap-2">
                <Building className="w-4 h-4 text-brand" /> Business Verification & Tax (KYC)
              </h2>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-positive-tint text-positive">
                <ShieldCheck className="w-4 h-4" /> KYC Verified
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Business Legal Entity Type</label>
                <select
                  value={settings.businessType}
                  onChange={(e) => setSettings({ ...settings, businessType: e.target.value })}
                  className="input font-semibold"
                >
                  <option value="Private Limited Company">Private Limited Company</option>
                  <option value="Partnership / LLP">Partnership / LLP</option>
                  <option value="Sole Proprietorship">Sole Proprietorship</option>
                  <option value="Individual Seller">Individual Seller</option>
                </select>
              </div>

              <div>
                <label className="label">GSTIN (Goods and Services Tax ID)</label>
                <input
                  type="text"
                  required
                  value={settings.gstin}
                  onChange={(e) => setSettings({ ...settings, gstin: e.target.value.toUpperCase() })}
                  className="input font-mono font-bold uppercase tracking-wider"
                />
              </div>

              <div>
                <label className="label">Business PAN Number</label>
                <input
                  type="text"
                  required
                  value={settings.panNumber}
                  onChange={(e) => setSettings({ ...settings, panNumber: e.target.value.toUpperCase() })}
                  className="input font-mono font-bold uppercase tracking-wider"
                />
              </div>

              <div>
                <label className="label">Authorized Signatory / Owner Name</label>
                <input
                  type="text"
                  required
                  value={settings.ownerName}
                  onChange={(e) => setSettings({ ...settings, ownerName: e.target.value })}
                  className="input"
                />
              </div>
            </div>
          </div>

          {/* Bank Account for Automated Payouts */}
          <div className="card p-6 border border-line">
            <h2 className="text-base font-bold text-ink mb-4 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-brand" /> Payout Bank Account Details
            </h2>
            <p className="text-xs text-ink-3 mb-4">
              Your sales settlements are deposited directly into this verified commercial account via NEFT / RTGS.
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Beneficiary Account Name</label>
                <input
                  type="text"
                  required
                  value={settings.bankAccountName}
                  onChange={(e) => setSettings({ ...settings, bankAccountName: e.target.value })}
                  className="input font-semibold"
                />
              </div>

              <div>
                <label className="label">Bank Account Number</label>
                <input
                  type="text"
                  required
                  value={settings.bankAccountNumber}
                  onChange={(e) => setSettings({ ...settings, bankAccountNumber: e.target.value })}
                  className="input font-mono font-bold tracking-wider"
                />
              </div>

              <div>
                <label className="label">IFSC Code (11 alphanumeric characters)</label>
                <input
                  type="text"
                  required
                  value={settings.bankIfsc}
                  onChange={(e) => setSettings({ ...settings, bankIfsc: e.target.value.toUpperCase() })}
                  className="input font-mono font-bold uppercase tracking-wider"
                />
              </div>

              <div>
                <label className="label">Bank Name & Branch</label>
                <input
                  type="text"
                  required
                  value={settings.bankName}
                  onChange={(e) => setSettings({ ...settings, bankName: e.target.value })}
                  className="input"
                />
              </div>
            </div>
          </div>

          {/* Operational Notifications */}
          <div className="card p-6 border border-line">
            <h2 className="text-base font-bold text-ink mb-4 flex items-center gap-2">
              <Bell className="w-4 h-4 text-brand" /> Notification Preferences
            </h2>

            <div className="space-y-3">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.notifyOnNewOrder}
                  onChange={(e) => setSettings({ ...settings, notifyOnNewOrder: e.target.checked })}
                  className="w-4 h-4 rounded text-brand focus:ring-brand border-line-strong"
                />
                <div>
                  <p className="text-sm font-semibold text-ink">Instant New Order Alert</p>
                  <p className="text-xs text-ink-3">Receive email and SMS notification when a shopper checks out your product.</p>
                </div>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.notifyOnLowStock}
                  onChange={(e) => setSettings({ ...settings, notifyOnLowStock: e.target.checked })}
                  className="w-4 h-4 rounded text-brand focus:ring-brand border-line-strong"
                />
                <div>
                  <p className="text-sm font-semibold text-ink">Low Stock Warning</p>
                  <p className="text-xs text-ink-3">Notify warehouse when SKU units drop below safety buffer threshold (&le; 5).</p>
                </div>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.notifyOnPayout}
                  onChange={(e) => setSettings({ ...settings, notifyOnPayout: e.target.checked })}
                  className="w-4 h-4 rounded text-brand focus:ring-brand border-line-strong"
                />
                <div>
                  <p className="text-sm font-semibold text-ink">Settlement Credit Confirmation</p>
                  <p className="text-xs text-ink-3">Receive digital UTR remittance receipt whenever payout is credited to bank.</p>
                </div>
              </label>
            </div>
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={saving} className="btn btn-primary btn-lg font-bold">
              <Save className="w-4 h-4 mr-2" />
              <span>{saving ? "Saving…" : "Save All Settings"}</span>
            </button>
          </div>
        </form>
      </LoadState>
    </>
  );
}

