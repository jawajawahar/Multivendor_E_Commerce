"use client";

import { useState } from "react";
import { 
  Check, 
  Clock, 
  Globe2, 
  MapPin, 
  Navigation, 
  PackageCheck, 
  Plus, 
  Save, 
  Search, 
  Truck 
} from "lucide-react";
import { lkr } from "@/lib/format";
import { PageHeader, Tabs } from "@/components/console/ConsoleShell";
import { StatusMark } from "@/components/ui/StatusMark";

interface Carrier {
  id: string;
  name: string;
  code: string;
  serviceType: string;
  status: "ACTIVE" | "MAINTENANCE" | "DISABLED";
  avgDeliveryDays: string;
  slaRate: number;
  apiConnected: boolean;
}

interface DeliveryZone {
  id: string;
  zoneName: string;
  statesIncluded: string;
  baseWeightKg: number;
  ratePerBase: number;
  ratePerAddlKg: number;
  estimatedDays: string;
}

export default function AdminShippingPage() {
  const [tab, setTab] = useState<"PARTNERS" | "ZONES" | "TRACKING">("PARTNERS");
  const [freeShippingThreshold, setFreeShippingThreshold] = useState(1999);
  const [saved, setSaved] = useState(false);

  const [carriers, setCarriers] = useState<Carrier[]>([
    { id: "C1", name: "Blue Dart Express", code: "BLUEDART", serviceType: "Air Express Priority", status: "ACTIVE", avgDeliveryDays: "1-2 days", slaRate: 98.6, apiConnected: true },
    { id: "C2", name: "Delhivery Surface & Express", code: "DELHIVERY", serviceType: "Surface & Air Cargo", status: "ACTIVE", avgDeliveryDays: "2-4 days", slaRate: 96.2, apiConnected: true },
    { id: "C3", name: "Shadowfax Hyperlocal", code: "SHADOWFAX", serviceType: "Same Day & Next Day Intracities", status: "ACTIVE", avgDeliveryDays: "1 day", slaRate: 94.8, apiConnected: true },
    { id: "C4", name: "India Post Speed Post", code: "INDIAPOST", serviceType: "Pan-India Rural Reach", status: "ACTIVE", avgDeliveryDays: "3-6 days", slaRate: 91.5, apiConnected: true },
  ]);

  const [zones, setZones] = useState<DeliveryZone[]>([
    { id: "Z1", zoneName: "Zone A · Local Intracities", statesIncluded: "Chennai, Bengaluru, Coimbatore Metropolitan areas", baseWeightKg: 0.5, ratePerBase: 49, ratePerAddlKg: 25, estimatedDays: "24-48 hours" },
    { id: "Z2", zoneName: "Zone B · Regional South", statesIncluded: "Tamil Nadu, Karnataka, Kerala, Andhra Pradesh, Telangana", baseWeightKg: 0.5, ratePerBase: 79, ratePerAddlKg: 35, estimatedDays: "2-3 business days" },
    { id: "Z3", zoneName: "Zone C · Pan-India Metro & Rest", statesIncluded: "Maharashtra, Delhi NCR, Gujarat, West Bengal & Tier-2 cities", baseWeightKg: 0.5, ratePerBase: 99, ratePerAddlKg: 45, estimatedDays: "3-5 business days" },
    { id: "Z4", zoneName: "Zone D · Special Regions", statesIncluded: "North East, Jammu & Kashmir, Andaman & Nicobar, Lakshadweep", baseWeightKg: 0.5, ratePerBase: 149, ratePerAddlKg: 65, estimatedDays: "5-8 business days" },
  ]);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <>
      <PageHeader
        title="Shipping & Logistics"
        description="Configure automated carrier API integrations, multi-zone shipping rate tables, and platform delivery SLAs."
        actions={
          <button onClick={handleSave} className="btn btn-primary font-bold flex items-center gap-2">
            {saved ? <Check className="w-4 h-4 text-emerald-300" /> : <Save className="w-4 h-4" />}
            {saved ? "Settings Saved!" : "Save Logistics Rules"}
          </button>
        }
      />

      {/* Free Shipping Global Rule */}
      <div className="card p-5 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-paper to-tile/60">
        <div>
          <h3 className="font-bold text-ink text-base">Free Marketplace Shipping Rule</h3>
          <p className="text-xs text-ink-3 mt-0.5">Orders exceeding this amount automatically receive zero-fee shipping at checkout.</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-ink-2">Threshold:</span>
          <div className="relative w-36">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-ink-3">Rs.</span>
            <input
              type="number"
              value={freeShippingThreshold}
              onChange={(e) => setFreeShippingThreshold(Number(e.target.value))}
              className="input num font-black text-ink pl-7 py-1 text-lg"
            />
          </div>
        </div>
      </div>

      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { id: "PARTNERS", label: "Courier Partners & APIs", count: carriers.length },
          { id: "ZONES", label: "Delivery Zones & Rates", count: zones.length },
          { id: "TRACKING", label: "Live Consignment Tracking", count: 8 },
        ]}
      />

      {tab === "PARTNERS" && (
        <div className="grid gap-4 sm:grid-cols-2">
          {carriers.map((c) => (
            <div key={c.id} className="card p-5 space-y-3 border hover:border-line-strong transition-all">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="font-bold text-ink text-base">{c.name}</h4>
                  <p className="text-xs text-ink-3 font-mono mt-0.5">CODE: {c.code} · {c.serviceType}</p>
                </div>
                <StatusMark tone={c.status === "ACTIVE" ? "positive" : "warning"}>
                  {c.status}
                </StatusMark>
              </div>

              <div className="grid grid-cols-2 gap-2 bg-tile/50 p-2.5 rounded-lg text-xs">
                <div>
                  <span className="text-ink-3 block">Avg. Transit Time:</span>
                  <span className="font-bold text-ink">{c.avgDeliveryDays}</span>
                </div>
                <div>
                  <span className="text-ink-3 block">SLA Compliance:</span>
                  <span className="font-bold text-emerald-700">{c.slaRate}% on-time</span>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <span className="text-emerald-800 font-semibold flex items-center gap-1">
                  <Check className="w-3.5 h-3.5 text-emerald-600" /> Webhook API Connected
                </span>
                <button className="text-brand font-semibold hover:underline">
                  Configure API Keys ↗
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "ZONES" && (
        <div className="card overflow-hidden">
          <table className="w-full text-left border-collapse text-[14px]">
            <thead>
              <tr className="border-b border-line bg-tile/40 text-[12px] uppercase font-bold text-ink-3">
                <th className="py-3 px-4">Zone & Coverage</th>
                <th className="py-3 px-4">Base Weight</th>
                <th className="py-3 px-4">Base Rate</th>
                <th className="py-3 px-4">Addl. 500g Rate</th>
                <th className="py-3 px-4">Est. Delivery</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {zones.map((z) => (
                <tr key={z.id} className="hover:bg-paper/40">
                  <td className="py-3.5 px-4">
                    <p className="font-bold text-ink">{z.zoneName}</p>
                    <p className="text-xs text-ink-3 mt-0.5">{z.statesIncluded}</p>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-ink-2">
                    {z.baseWeightKg} kg
                  </td>
                  <td className="py-3.5 px-4 num font-bold text-ink">
                    {lkr(z.ratePerBase)}
                  </td>
                  <td className="py-3.5 px-4 num font-semibold text-ink-2">
                    +{lkr(z.ratePerAddlKg)}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-semibold text-emerald-800">
                    {z.estimatedDays}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "TRACKING" && (
        <div className="card p-6 text-center space-y-3">
          <Navigation className="w-10 h-10 text-brand mx-auto" />
          <h3 className="font-bold text-lg text-ink">Real-time GPS Carrier Manifest Integration</h3>
          <p className="text-sm text-ink-3 max-w-md mx-auto">
            Live consignment tracking syncs directly with Blue Dart and Delhivery Airway Bill (AWB) API webhooks for automated dispatch-to-doorstep milestones.
          </p>
          <div className="pt-2">
            <span className="text-xs font-mono font-bold bg-tile text-ink px-3 py-1.5 rounded-lg border border-line inline-block">
              ACTIVE WEBHOOK LISTENER: https://hashnate.com/api/v1/shipping/webhook
            </span>
          </div>
        </div>
      )}
    </>
  );
}
