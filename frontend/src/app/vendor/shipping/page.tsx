"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  Package,
  Plus,
  Save,
  Search,
  Truck,
} from "lucide-react";
import { useSeller } from "@/lib/console-state";
import { formatDate, lkr } from "@/lib/format";
import { LoadState, PageHeader } from "@/components/console/ConsoleShell";
import { Dialog } from "@/components/ui/Dialog";

interface ShippingZone {
  id: string;
  name: string;
  states: string;
  deliveryDays: string;
  standardRate: number;
  expressRate: number;
  freeShippingAbove: number;
}

const DEFAULT_ZONES: ShippingZone[] = [
  {
    id: "zone-1",
    name: "Local / Intra-State Zone",
    states: "Tamil Nadu, Pondicherry",
    deliveryDays: "1 – 2 business days",
    standardRate: 49,
    expressRate: 99,
    freeShippingAbove: 999,
  },
  {
    id: "zone-2",
    name: "Regional South Zone",
    states: "Karnataka, Kerala, Andhra Pradesh, Telangana",
    deliveryDays: "2 – 3 business days",
    standardRate: 79,
    expressRate: 149,
    freeShippingAbove: 1499,
  },
  {
    id: "zone-3",
    name: "Rest of India (Pan-India)",
    states: "Maharashtra, Delhi NCR, Gujarat, West Bengal & other states",
    deliveryDays: "4 – 6 business days",
    standardRate: 119,
    expressRate: 229,
    freeShippingAbove: 1999,
  },
];

interface CourierPartner {
  id: string;
  name: string;
  serviceType: string;
  status: "CONNECTED" | "AVAILABLE";
  avgRating: number;
}

const COURIER_PARTNERS: CourierPartner[] = [
  { id: "bluedart", name: "Blue Dart Express", serviceType: "Air Express & Surface", status: "CONNECTED", avgRating: 4.8 },
  { id: "delhivery", name: "Delhivery Logistics", serviceType: "Hyperlocal & Pan-India", status: "CONNECTED", avgRating: 4.7 },
  { id: "shadowfax", name: "Shadowfax Express", serviceType: "Same-Day / Next-Day", status: "AVAILABLE", avgRating: 4.5 },
  { id: "indiapost", name: "India Post Speed Post", serviceType: "Rural & Remote Reach", status: "AVAILABLE", avgRating: 4.3 },
];

export default function ShippingPage() {
  const { orders, loading, error, reload } = useSeller();
  const [zones, setZones] = useState<ShippingZone[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("vendor_shipping_zones");
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {}
      }
    }
    return DEFAULT_ZONES;
  });

  const [editingZone, setEditingZone] = useState<ShippingZone | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [carrierFilter, setCarrierFilter] = useState("ALL");

  const saveZone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingZone) return;
    const updated = zones.map((z) => (z.id === editingZone.id ? editingZone : z));
    setZones(updated);
    if (typeof window !== "undefined") {
      localStorage.setItem("vendor_shipping_zones", JSON.stringify(updated));
    }
    setEditingZone(null);
    setSuccessMsg(`Updated shipping rates for ${editingZone.name}.`);
    setTimeout(() => setSuccessMsg(null), 3000);
  };

  // Dispatched packages from orders
  const dispatchedOrders = orders.filter((o) => o.status === "SHIPPED" || o.status === "DELIVERED");

  return (
    <>
      <PageHeader
        title="Shipping, Delivery & Carrier Integrations"
        description="Configure your regional shipping rates, delivery time commitments, integrated courier partners, and active consignment tracking."
      />

      {successMsg && (
        <div className="mb-6 rounded-lg border border-positive/30 bg-positive-tint px-5 py-3 font-semibold text-positive flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{successMsg}</span>
        </div>
      )}

      <LoadState loading={loading} error={error} onRetry={reload}>
        {/* Delivery Zones & Rates Configuration */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold text-ink">Delivery Zones & Rate Rules</h2>
              <p className="text-xs text-ink-3">Shoppers are charged shipping based on their destination PIN code.</p>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {zones.map((zone) => (
              <div key={zone.id} className="card p-5 border border-line flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-ink text-base flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-brand" /> {zone.name}
                    </span>
                    <button
                      onClick={() => setEditingZone(zone)}
                      className="text-xs text-brand font-bold hover:underline"
                    >
                      Edit Rates
                    </button>
                  </div>
                  <p className="text-xs text-ink-3 mt-1.5 line-clamp-2">{zone.states}</p>
                  <p className="text-xs font-semibold text-ink-2 mt-2 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-ink-3" /> SLA: {zone.deliveryDays}
                  </p>

                  <div className="mt-4 pt-3 border-t border-line space-y-2 text-sm">
                    <div className="flex justify-between items-center">
                      <span className="text-ink-3">Standard Delivery:</span>
                      <span className="font-bold text-ink num">{lkr(zone.standardRate)}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-ink-3">Express Courier:</span>
                      <span className="font-bold text-ink num">{lkr(zone.expressRate)}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-ink-3">Free Delivery Over:</span>
                      <span className="font-bold text-positive num">{lkr(zone.freeShippingAbove)}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-line/60">
                  <span className="inline-block px-2 py-0.5 rounded text-[11px] font-bold bg-positive-tint text-positive">
                    Active & Serving
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Integrated Courier Partners */}
        <div className="mb-8">
          <div className="mb-4">
            <h2 className="text-lg font-bold text-ink">Integrated Courier Partners</h2>
            <p className="text-xs text-ink-3">Automated AWB generation, manifest pickup requests, and real-time webhook tracking.</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {COURIER_PARTNERS.map((carrier) => (
              <div key={carrier.id} className="card p-4 border border-line flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-ink text-sm flex items-center gap-1.5">
                      <Truck className="w-4 h-4 text-ink-2" /> {carrier.name}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        carrier.status === "CONNECTED"
                          ? "bg-positive-tint text-positive"
                          : "bg-paper text-ink-3 border border-line"
                      }`}
                    >
                      {carrier.status}
                    </span>
                  </div>
                  <p className="text-xs text-ink-3 mt-1">{carrier.serviceType}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-line flex items-center justify-between text-xs">
                  <span className="text-ink-3">Reliability: ★ {carrier.avgRating}</span>
                  {carrier.status === "CONNECTED" ? (
                    <span className="text-positive font-bold">API Ready</span>
                  ) : (
                    <button
                      onClick={() => alert(`Connect account credentials for ${carrier.name}`)}
                      className="text-brand font-bold hover:underline"
                    >
                      Connect &rarr;
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Active Dispatches & Consignment Tracking */}
        <div className="card p-5 border border-line">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold text-ink">Recent Consignment Shipments</h2>
              <p className="text-xs text-ink-3">Live tracking of dispatched orders and delivery milestones.</p>
            </div>
          </div>

          {dispatchedOrders.length === 0 ? (
            <div className="py-12 text-center text-ink-3">
              <Package className="w-10 h-10 mx-auto mb-2 opacity-50" />
              <p className="font-semibold text-ink">No shipments dispatched yet.</p>
              <p className="text-xs mt-1">When you mark orders as shipped, their tracking numbers appear here.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-paper/60 text-xs font-bold uppercase text-ink-3">
                    <th className="py-3 px-3">Sub-Order #</th>
                    <th className="py-3 px-3">Customer & Destination</th>
                    <th className="py-3 px-3">Courier Partner</th>
                    <th className="py-3 px-3">AWB / Tracking Number</th>
                    <th className="py-3 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {dispatchedOrders.map((o) => (
                    <tr key={o.id} className="hover:bg-paper/40">
                      <td className="py-3 px-3 font-mono font-bold text-ink">{o.subOrderNumber}</td>
                      <td className="py-3 px-3">
                        <p className="font-semibold text-ink">{o.customerName || "Customer"}</p>
                        <p className="text-xs text-ink-3 line-clamp-1">{o.shippingAddress || "Standard Address"}</p>
                      </td>
                      <td className="py-3 px-3 font-medium text-ink">Blue Dart Express</td>
                      <td className="py-3 px-3 font-mono text-xs text-brand font-bold">
                        <span className="inline-flex items-center gap-1 hover:underline cursor-pointer">
                          AWB-8839{o.id}49 <ExternalLink className="w-3 h-3" />
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                            o.status === "DELIVERED"
                              ? "bg-positive-tint text-positive"
                              : "bg-brand-tint text-brand-ink"
                          }`}
                        >
                          {o.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </LoadState>

      {/* Edit Zone Dialog */}
      {editingZone && (
        <Dialog
          open
          onClose={() => setEditingZone(null)}
          title={`Configure Rates · ${editingZone.name}`}
          description="Adjust standard delivery, express fees, and free shipping minimum threshold."
          footer={
            <>
              <button onClick={() => setEditingZone(null)} className="btn btn-secondary">
                Cancel
              </button>
              <button form="zone-form" type="submit" className="btn btn-primary font-bold">
                Save Rates
              </button>
            </>
          }
        >
          <form id="zone-form" onSubmit={saveZone} className="space-y-4">
            <div>
              <label className="label">Delivery SLA Commitment</label>
              <input
                type="text"
                required
                value={editingZone.deliveryDays}
                onChange={(e) => setEditingZone({ ...editingZone, deliveryDays: e.target.value })}
                className="input"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Standard Shipping Fee (Rs.)</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={editingZone.standardRate}
                  onChange={(e) => setEditingZone({ ...editingZone, standardRate: Number(e.target.value) })}
                  className="input num font-bold"
                />
              </div>
              <div>
                <label className="label">Express Courier Fee (Rs.)</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={editingZone.expressRate}
                  onChange={(e) => setEditingZone({ ...editingZone, expressRate: Number(e.target.value) })}
                  className="input num font-bold"
                />
              </div>
            </div>
            <div>
              <label className="label">Free Shipping Minimum Order Value (Rs.)</label>
              <input
                type="number"
                min={0}
                required
                value={editingZone.freeShippingAbove}
                onChange={(e) => setEditingZone({ ...editingZone, freeShippingAbove: Number(e.target.value) })}
                className="input num font-bold"
              />
            </div>
          </form>
        </Dialog>
      )}
    </>
  );
}

