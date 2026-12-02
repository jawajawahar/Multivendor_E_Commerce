"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, RefreshCw, Save } from "lucide-react";
import { ActionError, PageHeader } from "@/components/console/ConsoleShell";
import { DEFAULT_PLATFORM_SETTINGS, PlatformSettings } from "@/lib/platform-settings";

interface ServiceHealth {
  name: string;
  endpoint: string;
  role: string;
  status: "UP" | "DOWN";
  latencyMs: number;
}

type SettingsTab = "GENERAL" | "PAYMENTS" | "COMMERCE" | "SECURITY" | "HEALTH";

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-150 focus:outline-none ${
        checked ? "bg-[#1B6CF2]" : "bg-slate-200"
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition duration-150 ${
          checked ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </button>
  );
}

export default function AdminSettingsPage() {
  const [tab, setTab] = useState<SettingsTab>("GENERAL");
  const [settings, setSettings] = useState<PlatformSettings>(DEFAULT_PLATFORM_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [health, setHealth] = useState<ServiceHealth[]>([]);
  const [healthCheckedAt, setHealthCheckedAt] = useState<string | null>(null);
  const [loadingHealth, setLoadingHealth] = useState(false);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/settings", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json?.data) throw new Error(json?.error || "Failed to load settings");
      setSettings(json.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load settings");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadHealth = useCallback(async () => {
    setLoadingHealth(true);
    try {
      const res = await fetch("/api/health-check", { cache: "no-store" });
      const json = await res.json();
      if (Array.isArray(json?.services)) {
        setHealth(json.services);
        setHealthCheckedAt(json.checkedAt || null);
      }
    } catch {
      // ignore transient probe errors
    } finally {
      setLoadingHealth(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
    loadHealth();
  }, [loadSettings, loadHealth]);

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const json = await res.json();
      if (!res.ok || !json?.data) throw new Error(json?.error || "Failed to save settings");
      setSettings(json.data);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  const upCount = health.filter((h) => h.status === "UP").length;

  const tabs: { id: SettingsTab; label: string }[] = [
    { id: "GENERAL", label: "General & Branding" },
    { id: "PAYMENTS", label: "Checkout Payments" },
    { id: "COMMERCE", label: "Commerce & Tax" },
    { id: "SECURITY", label: "Security & Policy" },
    { id: "HEALTH", label: health.length ? `System Health (${upCount}/${health.length})` : "System Health" },
  ];

  return (
    <>
      <PageHeader
        title="System Settings"
        description="Manage storefront identity, checkout payment methods, tax rules, and server health."
        actions={
          <button
            onClick={handleSave}
            disabled={saving || loading}
            className="btn btn-primary font-semibold flex items-center gap-2"
          >
            {saved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
            <span>{saving ? "Saving…" : saved ? "Saved" : "Save Settings"}</span>
          </button>
        }
      />

      {/* Clean underline navigation bar */}
      <div className="flex flex-wrap gap-1 border-b border-[#DCE6F5] mb-6">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
              tab === t.id
                ? "border-[#1B6CF2] text-[#0D2459]"
                : "border-transparent text-[#64748B] hover:text-[#0D2459]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mb-4">
        <ActionError message={error} />
      </div>

      {loading ? (
        <div className="rounded-xl border border-[#DCE6F5] bg-white p-10 text-center text-sm text-[#64748B]">
          Loading settings…
        </div>
      ) : (
        <>
          {tab === "GENERAL" && (
            <div className="space-y-6">
              {/* Section 1: Store Identity */}
              <div className="grid gap-4 lg:grid-cols-[260px_1fr] items-start">
                <div className="pt-1">
                  <h3 className="text-sm font-bold text-[#0D2459]">Store Identity</h3>
                  <p className="text-xs text-[#64748B] mt-1 leading-relaxed">
                    Displayed in the public store footer, legal notice, and buyer support details.
                  </p>
                </div>
                <div className="rounded-xl border border-[#DCE6F5] bg-white p-6 space-y-4">
                  <div>
                    <label className="label">Marketplace Name</label>
                    <input
                      value={settings.marketplaceName}
                      onChange={(e) => setSettings({ ...settings, marketplaceName: e.target.value })}
                      className="input font-medium"
                    />
                  </div>
                  <div>
                    <label className="label">Footer Description</label>
                    <textarea
                      rows={4}
                      value={settings.storeTagline}
                      onChange={(e) => setSettings({ ...settings, storeTagline: e.target.value })}
                      className="input !h-auto min-h-[110px] py-3 !rounded-xl leading-relaxed resize-y"
                    />
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="label">Support Email</label>
                      <input
                        type="email"
                        value={settings.supportEmail}
                        onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
                        className="input"
                      />
                    </div>
                    <div>
                      <label className="label">Support Helpline</label>
                      <input
                        value={settings.supportPhone}
                        onChange={(e) => setSettings({ ...settings, supportPhone: e.target.value })}
                        className="input"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 2: Maintenance Notice */}
              <div className="grid gap-4 lg:grid-cols-[260px_1fr] items-start">
                <div className="pt-1">
                  <h3 className="text-sm font-bold text-[#0D2459]">Maintenance Notice</h3>
                  <p className="text-xs text-[#64748B] mt-1 leading-relaxed">
                    Show a site-wide announcement banner at the top of the public storefront.
                  </p>
                </div>
                <div className="rounded-xl border border-[#DCE6F5] bg-white p-6 space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-[#0D2459]">Enable Maintenance Banner</p>
                      <p className="text-xs text-[#64748B] mt-0.5">
                        {settings.maintenanceMode ? "Currently visible to all shoppers." : "Storefront is operating normally."}
                      </p>
                    </div>
                    <ToggleSwitch
                      checked={settings.maintenanceMode}
                      onChange={(val) => setSettings({ ...settings, maintenanceMode: val })}
                      label="Enable Maintenance Banner"
                    />
                  </div>
                  {settings.maintenanceMode && (
                    <div className="pt-3 border-t border-[#EEF3FA]">
                      <label className="label">Banner Message</label>
                      <input
                        value={settings.maintenanceMessage}
                        onChange={(e) => setSettings({ ...settings, maintenanceMessage: e.target.value })}
                        className="input"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === "PAYMENTS" && (
            <div className="grid gap-4 lg:grid-cols-[260px_1fr] items-start">
              <div className="pt-1">
                <h3 className="text-sm font-bold text-[#0D2459]">Checkout Methods</h3>
                <p className="text-xs text-[#64748B] mt-1 leading-relaxed">
                  Control which payment options appear to customers during checkout.
                </p>
              </div>
              <div className="rounded-xl border border-[#DCE6F5] bg-white divide-y divide-[#EEF3FA]">
                {[
                  {
                    key: "enableCod" as const,
                    title: "Cash on Delivery (COD)",
                    desc: "Buyers pay in LKR cash when the courier delivers the package.",
                  },
                  {
                    key: "enableCard" as const,
                    title: "Credit & Debit Cards",
                    desc: "Accept Visa and Mastercard payments at checkout.",
                  },
                  {
                    key: "enableBankTransfer" as const,
                    title: "Bank Transfer / Net Banking",
                    desc: "Allow direct online bank transfers.",
                  },
                  {
                    key: "enableUpi" as const,
                    title: "UPI / Instant Wallet",
                    desc: "Optional instant VPA / wallet payment method.",
                  },
                ].map((item) => (
                  <div key={item.key} className="p-5 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-[#0D2459]">{item.title}</p>
                      <p className="text-xs text-[#64748B] mt-0.5">{item.desc}</p>
                    </div>
                    <ToggleSwitch
                      checked={settings[item.key]}
                      onChange={(val) => setSettings({ ...settings, [item.key]: val })}
                      label={item.title}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "COMMERCE" && (
            <div className="space-y-6">
              <div className="grid gap-4 lg:grid-cols-[260px_1fr] items-start">
                <div className="pt-1">
                  <h3 className="text-sm font-bold text-[#0D2459]">Marketplace &amp; Tax Rules</h3>
                  <p className="text-xs text-[#64748B] mt-1 leading-relaxed">
                    Configure default seller commission, minimum order amount, and tax display.
                  </p>
                </div>
                <div className="rounded-xl border border-[#DCE6F5] bg-white p-6 space-y-5">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="label">Default Seller Commission (%)</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step={0.5}
                        value={settings.defaultCommissionPercent}
                        onChange={(e) =>
                          setSettings({ ...settings, defaultCommissionPercent: Number(e.target.value) || 0 })
                        }
                        className="input num font-semibold"
                      />
                    </div>
                    <div>
                      <label className="label">Minimum Order Amount (Rs. LKR)</label>
                      <input
                        type="number"
                        min={0}
                        step={50}
                        value={settings.minOrderAmount}
                        onChange={(e) =>
                          setSettings({ ...settings, minOrderAmount: Math.max(0, Number(e.target.value) || 0) })
                        }
                        className="input num font-semibold"
                      />
                    </div>
                    <div>
                      <label className="label">Tax Label (e.g. VAT, GST)</label>
                      <input
                        value={settings.taxLabel}
                        onChange={(e) => setSettings({ ...settings, taxLabel: e.target.value.toUpperCase() })}
                        className="input font-semibold"
                      />
                    </div>
                    <div>
                      <label className="label">Tax Rate (%)</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step={0.5}
                        value={settings.taxRatePercent}
                        onChange={(e) =>
                          setSettings({ ...settings, taxRatePercent: Math.max(0, Number(e.target.value) || 0) })
                        }
                        className="input num font-semibold"
                      />
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[#EEF3FA] flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-[#0D2459]">Catalog Prices Include Tax</p>
                      <p className="text-xs text-[#64748B] mt-0.5">
                        Shown in the storefront footer ({settings.pricesIncludeTax ? `Prices include ${settings.taxLabel}` : `Prices exclude ${settings.taxLabel}`}).
                      </p>
                    </div>
                    <ToggleSwitch
                      checked={settings.pricesIncludeTax}
                      onChange={(val) => setSettings({ ...settings, pricesIncludeTax: val })}
                      label="Catalog Prices Include Tax"
                    />
                  </div>

                  <div className="pt-4 border-t border-[#EEF3FA] flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-[#0D2459]">Accept New Seller Applications</p>
                      <p className="text-xs text-[#64748B] mt-0.5">
                        Controls whether &ldquo;Sell on Marketplace&rdquo; is open in the storefront header.
                      </p>
                    </div>
                    <ToggleSwitch
                      checked={settings.allowNewSellerApplications}
                      onChange={(val) => setSettings({ ...settings, allowNewSellerApplications: val })}
                      label="Accept New Seller Applications"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === "SECURITY" && (
            <div className="grid gap-4 lg:grid-cols-[260px_1fr] items-start">
              <div className="pt-1">
                <h3 className="text-sm font-bold text-[#0D2459]">Access &amp; Session Policy</h3>
                <p className="text-xs text-[#64748B] mt-1 leading-relaxed">
                  Password strength requirements and idle session timeout for console users.
                </p>
              </div>
              <div className="rounded-xl border border-[#DCE6F5] bg-white p-6 space-y-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-[#0D2459]">Require Strong Passwords</p>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Enforce minimum 8-character passwords for new buyer and seller accounts.
                    </p>
                  </div>
                  <ToggleSwitch
                    checked={settings.requireStrongPasswords}
                    onChange={(val) => setSettings({ ...settings, requireStrongPasswords: val })}
                    label="Require Strong Passwords"
                  />
                </div>

                <div className="pt-4 border-t border-[#EEF3FA]">
                  <label className="label">Session Timeout (Minutes)</label>
                  <input
                    type="number"
                    min={5}
                    max={1440}
                    value={settings.sessionTimeoutMinutes}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        sessionTimeoutMinutes: Math.max(5, Number(e.target.value) || 60),
                      })
                    }
                    className="input num font-semibold max-w-xs"
                  />
                </div>

                {settings.updatedAt && (
                  <p className="text-xs text-[#64748B] pt-3 border-t border-[#EEF3FA]">
                    Last saved: {new Date(settings.updatedAt).toLocaleString()}
                  </p>
                )}
              </div>
            </div>
          )}

          {tab === "HEALTH" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[#64748B]">
                  Live TCP probes for microservices, PostgreSQL (5432), and Postfix SMTP (25).
                  {healthCheckedAt && ` Checked at ${new Date(healthCheckedAt).toLocaleTimeString()}`}
                </p>
                <button
                  type="button"
                  onClick={loadHealth}
                  disabled={loadingHealth}
                  className="btn btn-secondary btn-sm font-semibold flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingHealth ? "animate-spin" : ""}`} />
                  <span>{loadingHealth ? "Checking…" : "Refresh"}</span>
                </button>
              </div>

              <div className="rounded-xl border border-[#DCE6F5] bg-white overflow-x-auto">
                <table className="data-table w-full">
                  <thead>
                    <tr>
                      <th>Service</th>
                      <th>Endpoint</th>
                      <th>Role</th>
                      <th className="text-right">Latency</th>
                      <th className="text-right pr-6">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF3FA]">
                    {health.map((svc) => (
                      <tr key={svc.endpoint}>
                        <td className="font-semibold text-[#0D2459] py-3">{svc.name}</td>
                        <td className="font-mono text-xs text-[#64748B] py-3">{svc.endpoint}</td>
                        <td className="text-xs text-[#526586] py-3">{svc.role}</td>
                        <td className="text-right font-mono text-xs text-[#64748B] num py-3">
                          {svc.latencyMs} ms
                        </td>
                        <td
                          className={`text-right pr-6 font-bold text-xs py-3 ${
                            svc.status === "UP" ? "text-emerald-700" : "text-red-600"
                          }`}
                        >
                          {svc.status}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </>
  );
}
