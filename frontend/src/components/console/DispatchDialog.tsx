"use client";

import { useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { SellerOrder, useSeller } from "@/lib/console-state";
import { CARRIERS } from "@/lib/labels";
import { Dialog } from "@/components/ui/Dialog";
import { ActionError } from "./ConsoleShell";

export function DispatchDialog({ order, onClose }: { order: SellerOrder | null; onClose: () => void }) {
  const { reload } = useSeller();
  const [carrier, setCarrier] = useState(CARRIERS[0]);
  const [awb, setAwb] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setAwb("");
    setCarrier(CARRIERS[0]);
    setError(null);
  }, [order]);

  if (!order) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api.setSubOrderStatus(order.id, "SHIPPED", carrier, awb.trim());
      await reload();
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title="Mark as shipped"
      description={
        <>
          <span className="font-mono text-[13px]">{order.subOrderNumber}</span>
          {order.customerName ? ` · ${order.customerName}` : ""}
        </>
      }
      footer={
        <>
          <button type="button" onClick={onClose} className="btn btn-secondary">
            Cancel
          </button>
          <button form="dispatch" type="submit" disabled={saving || !awb.trim()} className="btn btn-primary">
            {saving ? "Saving…" : "Mark as shipped"}
          </button>
        </>
      }
    >
      <form id="dispatch" onSubmit={submit} className="space-y-4">
        <div className="rounded-md bg-paper px-4 py-3">
          {order.items.map((i) => (
            <p key={i.id} className="font-semibold">
              {i.name} <span className="text-ink-3 font-normal num">× {i.quantity}</span>
            </p>
          ))}
          {order.shippingAddress && <p className="text-ink-3 text-[14px] mt-1">{order.shippingAddress}</p>}
        </div>
        <div>
          <label htmlFor="carrier" className="label">Courier</label>
          <select id="carrier" value={carrier} onChange={(e) => setCarrier(e.target.value)} className="input">
            {CARRIERS.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="awb" className="label">AWB / tracking number</label>
          <input id="awb" required value={awb} onChange={(e) => setAwb(e.target.value)} placeholder="e.g. BLUEDART-8820145" className="input font-mono" autoFocus />
          <p className="hint">The buyer sees this on their orders page as soon as you save.</p>
        </div>
        <ActionError message={error} />
      </form>
    </Dialog>
  );
}
