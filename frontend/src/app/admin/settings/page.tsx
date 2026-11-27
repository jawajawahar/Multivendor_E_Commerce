"use client";

import { useState } from "react";
import { 
  Check, 
  Coins, 
  Database, 
  FileText, 
  Globe, 
  Lock, 
  Power, 
  Receipt, 
  Save, 
  Server, 
  ShieldCheck, 
  Sliders 
} from "lucide-react";
import { PageHeader, Tabs } from "@/components/console/ConsoleShell";

export default function AdminSettingsPage() {
  const [tab, setTab] = useState<"GENERAL" | "PAYMENTS" | "TAX" | "SECURITY" | "HEALTH">("GENERAL");
  const [saved, setSaved] = useState(false);

  // General Settings
  const [marketplaceName, setMarketplaceName] = useState("Hashnate Multi-Vendor Marketplace");
  const [supportEmail, setSupportEmail] = useState("support@hashnate.com");
  const [supportPhone, setSupportPhone] = useState("+91 800 123 4567");
  const [vacationMode, setVacationMode] = useState(false);

  // Tax Settings
  const [gstin, setGstin] = useState("33AAACH1234F1Z8");
  const [panNumber, setPanNumber] = useState("AAACH1234F");
  const [tcsEnabled, setTcsEnabled] = useState(true);

  // Payment Gateways
  const [razorpayActive, setRazorpayActive] = useState(true);
  const [stripeActive, setStripeActive] = useState(true);
  const [codActive, setCodActive] = useState(false);

  // Security
  const [enforce2FA, setEnforce2FA] = useState(true);
  const [sessionTimeoutMin, setSessionTimeoutMin] = useState(60);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <>
      <PageHeader
        title="System Settings & Security"
        description="Global platform parameters: marketplace configuration, regional currency (Rs. LKR), tax compliance (GST/TCS), and microservice health."
        actions={
          <button onClick={handleSave} className="btn btn-primary font-bold flex items-center gap-2">
            {saved ? <Check className="w-4 h-4 text-emerald-300" /> : <Save className="w-4 h-4" />}
            {saved ? "Settings Saved!" : "Save All Settings"}
          </button>
        }
      />

      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { id: "GENERAL", label: "General & Branding" },
          { id: "PAYMENTS", label: "Payment Gateways" },
          { id: "TAX", label: "GST & Tax Compliance" },
          { id: "SECURITY", label: "Security & 2FA" },
          { id: "HEALTH", label: "Microservices & DB Health" },
        ]}
      />

      {tab === "GENERAL" && (
        <div className="card p-6 max-w-2xl space-y-4">
          <div>
            <label className="label">Platform / Marketplace Name</label>
            <input
              value={marketplaceName}
              onChange={(e) => setMarketplaceName(e.target.value)}
              className="input font-semibold"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Customer Support Email</label>
              <input
                type="email"
                value={supportEmail}
                onChange={(e) => setSupportEmail(e.target.value)}
                className="input"
              />
            </div>
            <div>
              <label className="label">Merchant Support Helpline</label>
              <input
                value={supportPhone}
                onChange={(e) => setSupportPhone(e.target.value)}
                className="input"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-line flex items-center justify-between">
            <div>
              <span className="font-bold text-ink text-sm block">Maintenance Mode</span>
              <span className="text-xs text-ink-3">Show temporary under-maintenance banner to retail buyers.</span>
            </div>
            <button
              onClick={() => setVacationMode(!vacationMode)}
              className={`btn btn-sm font-bold ${vacationMode ? "bg-amber-600 text-white" : "btn-secondary"}`}
            >
              {vacationMode ? "Maintenance Active" : "Operational (Normal)"}
            </button>
          </div>
        </div>
      )}

      {tab === "PAYMENTS" && (
        <div className="grid gap-4 sm:grid-cols-2 max-w-3xl">
          <div className="card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-ink text-base">Razorpay Payment Gateway</h4>
              <button
                onClick={() => setRazorpayActive(!razorpayActive)}
                className={`btn btn-xs font-bold ${razorpayActive ? "bg-emerald-600 text-white" : "btn-secondary"}`}
              >
                {razorpayActive ? "Active" : "Disabled"}
              </button>
            </div>
            <p className="text-xs text-ink-3">UPI, Net Banking, Credit/Debit cards & EMI for domestic Indian payments.</p>
            <span className="text-xs font-mono font-bold text-ink-2 bg-tile p-1.5 rounded block">KEY: rzp_live_9948201...</span>
          </div>

          <div className="card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-ink text-base">Stripe International</h4>
              <button
                onClick={() => setStripeActive(!stripeActive)}
                className={`btn btn-xs font-bold ${stripeActive ? "bg-emerald-600 text-white" : "btn-secondary"}`}
              >
                {stripeActive ? "Active" : "Disabled"}
              </button>
            </div>
            <p className="text-xs text-ink-3">International cards, Apple Pay, Google Pay, and cross-border currencies.</p>
            <span className="text-xs font-mono font-bold text-ink-2 bg-tile p-1.5 rounded block">KEY: pk_live_51M0...</span>
          </div>
        </div>
      )}

      {tab === "TAX" && (
        <div className="card p-6 max-w-2xl space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Platform GSTIN</label>
              <input
                value={gstin}
                onChange={(e) => setGstin(e.target.value.toUpperCase())}
                className="input font-mono font-bold"
              />
            </div>
            <div>
              <label className="label">Marketplace PAN</label>
              <input
                value={panNumber}
                onChange={(e) => setPanNumber(e.target.value.toUpperCase())}
                className="input font-mono font-bold"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-line flex items-center justify-between">
            <div>
              <span className="font-bold text-ink text-sm block">Tax Collected at Source (TCS 1%)</span>
              <span className="text-xs text-ink-3">Under Section 52 of CGST Act for e-commerce operators.</span>
            </div>
            <button
              onClick={() => setTcsEnabled(!tcsEnabled)}
              className={`btn btn-sm font-bold ${tcsEnabled ? "bg-emerald-600 text-white" : "btn-secondary"}`}
            >
              {tcsEnabled ? "Enforced (1% TCS)" : "Disabled"}
            </button>
          </div>
        </div>
      )}

      {tab === "SECURITY" && (
        <div className="card p-6 max-w-2xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="font-bold text-ink text-sm block">Mandatory 2FA for Seller & Admin Consoles</span>
              <span className="text-xs text-ink-3">Require TOTP authenticator code on all privileged accounts.</span>
            </div>
            <button
              onClick={() => setEnforce2FA(!enforce2FA)}
              className={`btn btn-sm font-bold ${enforce2FA ? "bg-emerald-600 text-white" : "btn-secondary"}`}
            >
              {enforce2FA ? "Enforced" : "Optional"}
            </button>
          </div>

          <div className="pt-3 border-t border-line">
            <label className="label">Admin Inactive Session Timeout (Minutes)</label>
            <input
              type="number"
              value={sessionTimeoutMin}
              onChange={(e) => setSessionTimeoutMin(Number(e.target.value))}
              className="input num font-bold max-w-xs"
            />
          </div>
        </div>
      )}

      {tab === "HEALTH" && (
        <div className="card overflow-hidden">
          <table className="w-full text-left border-collapse text-[14px]">
            <thead>
              <tr className="border-b border-line bg-tile/40 text-[12px] uppercase font-bold text-ink-3">
                <th className="py-3 px-4">Component / Service</th>
                <th className="py-3 px-4">Port / URI</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4 text-right">Health Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              <tr className="hover:bg-paper/40">
                <td className="py-3 px-4 font-bold text-ink flex items-center gap-2">
                  <Server className="w-4 h-4 text-brand" /> API Gateway
                </td>
                <td className="py-3 px-4 font-mono text-xs text-ink-3">http://localhost:8080</td>
                <td className="py-3 px-4 text-xs">Route proxy & Circuit Breaker</td>
                <td className="py-3 px-4 text-right font-bold text-emerald-700">● UP (Online)</td>
              </tr>
              <tr className="hover:bg-paper/40">
                <td className="py-3 px-4 font-bold text-ink flex items-center gap-2">
                  <Server className="w-4 h-4 text-brand" /> Product Catalog Service
                </td>
                <td className="py-3 px-4 font-mono text-xs text-ink-3">http://localhost:8083</td>
                <td className="py-3 px-4 text-xs">Products, Trie Search, Heap Trending</td>
                <td className="py-3 px-4 text-right font-bold text-emerald-700">● UP (Online)</td>
              </tr>
              <tr className="hover:bg-paper/40">
                <td className="py-3 px-4 font-bold text-ink flex items-center gap-2">
                  <Server className="w-4 h-4 text-brand" /> User Service
                </td>
                <td className="py-3 px-4 font-mono text-xs text-ink-3">http://localhost:8081</td>
                <td className="py-3 px-4 text-xs">Auth, JWT tokens, buyer profiles</td>
                <td className="py-3 px-4 text-right font-bold text-emerald-700">● UP (Online)</td>
              </tr>
              <tr className="hover:bg-paper/40">
                <td className="py-3 px-4 font-bold text-ink flex items-center gap-2">
                  <Server className="w-4 h-4 text-brand" /> Vendor Service
                </td>
                <td className="py-3 px-4 font-mono text-xs text-ink-3">http://localhost:8082</td>
                <td className="py-3 px-4 text-xs">Merchant registration & KYC moderation</td>
                <td className="py-3 px-4 text-right font-bold text-emerald-700">● UP (Online)</td>
              </tr>
              <tr className="hover:bg-paper/40">
                <td className="py-3 px-4 font-bold text-ink flex items-center gap-2">
                  <Database className="w-4 h-4 text-brand" /> PostgreSQL 17 Database
                </td>
                <td className="py-3 px-4 font-mono text-xs text-ink-3">localhost:5432</td>
                <td className="py-3 px-4 text-xs">Primary Relational Storage</td>
                <td className="py-3 px-4 text-right font-bold text-emerald-700">● HEALTHY</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
