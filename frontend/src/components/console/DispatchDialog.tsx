"use client";

import { useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { SellerOrder, useOptionalSeller } from "@/lib/console-state";
import { CARRIERS } from "@/lib/labels";
import { Dialog } from "@/components/ui/Dialog";
import { ActionError } from "./ConsoleShell";

export function DispatchDialog({
  order,
  onClose,
  onDispatched,
}: {
  order: SellerOrder | null;
  onClose: () => void;
  onDispatched?: () => Promise<void> | void;
}) {
  const seller = useOptionalSeller();
  const [carrier, setCarrier] = useState(CARRIERS[0]);
  const [awb, setAwb] = useState("");
  const [saving, setSaving] = useState(false);
  const [autoBooking, setAutoBooking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setAwb("");
    setCarrier(CARRIERS[0]);
    setError(null);
  }, [order]);

  if (!order) return null;

  const getCarrierCode = (name: string) => {
    if (name.includes("Koombiyo")) return "KOOMBIYO";
    if (name.includes("Domex")) return "DOMEX";
    if (name.includes("PromptX")) return "PROMPTX";
    if (name.includes("Pronto")) return "PRONTO";
    if (name.includes("PickMe")) return "PICKME";
    return "KOOMBIYO";
  };

  const handleAutoBook = async () => {
    setAutoBooking(true);
    setError(null);
    try {
      const code = getCarrierCode(carrier);
      await api.bookCourierPickup({
        subOrderId: order.id,
        carrierCode: code,
        pickupNotes: `Pickup from store for Order ${order.subOrderNumber}`,
      });
      if (onDispatched) {
        await onDispatched();
      } else if (seller) {
        await seller.reload();
      }
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setAutoBooking(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api.setSubOrderStatus(order.id, "SHIPPED", carrier, awb.trim());
      if (onDispatched) {
        await onDispatched();
      } else if (seller) {
        await seller.reload();
      }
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
        <div className="p-3 bg-brand-tint/60 rounded-xl border border-brand/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-ink">Sri Lanka Automated Courier Dispatch</p>
            <p className="text-[11px] text-ink-3">Automatically generate AWB consignment and schedule pickup.</p>
          </div>
          <button
            type="button"
            onClick={handleAutoBook}
            disabled={autoBooking || saving}
            className="btn btn-sm btn-primary whitespace-nowrap text-xs font-bold shrink-0"
          >
            {autoBooking ? "Booking Pickup…" : "Auto-Generate AWB"}
          </button>
        </div>

        <div className="relative flex py-1 items-center">
          <div className="flex-grow border-t border-line"></div>
          <span className="flex-shrink mx-3 text-ink-4 text-[11px] font-semibold uppercase tracking-wider">or enter manual tracking</span>
          <div className="flex-grow border-t border-line"></div>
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
          <input id="awb" required value={awb} onChange={(e) => setAwb(e.target.value)} placeholder="e.g. KB-LK-98234120" className="input font-mono" />
          <p className="hint">The buyer sees this on their orders page as soon as you save.</p>
        </div>
        <ActionError message={error} />
      </form>
    </Dialog>
  );
}
