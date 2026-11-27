"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Minus, Plus, X } from "lucide-react";
import { useStore } from "@/lib/store-context";
import { CartItem } from "@/lib/types";
import { FREE_SHIPPING_THRESHOLD, lkr, shippingFor } from "@/lib/format";

export function groupByVendor(items: CartItem[]) {
  const groups = new Map<number, { vendorName: string; items: CartItem[] }>();
  items.forEach((item) => {
    const g = groups.get(item.vendorId) ?? { vendorName: item.vendorName || `Store #${item.vendorId}`, items: [] };
    g.items.push(item);
    groups.set(item.vendorId, g);
  });
  return Array.from(groups.entries()).map(([vendorId, g]) => ({ vendorId, ...g }));
}

export function QuantityStepper({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div className="inline-flex items-center h-8 border border-line-strong rounded-md">
      <button onClick={() => onChange(value - 1)} className="w-8 h-full flex items-center justify-center text-ink-2 hover:bg-paper rounded-l-md" aria-label="Decrease quantity">
        <Minus className="w-3.5 h-3.5" />
      </button>
      <span className="num w-8 text-center text-[13px] font-medium">{value}</span>
      <button onClick={() => onChange(value + 1)} className="w-8 h-full flex items-center justify-center text-ink-2 hover:bg-paper rounded-r-md" aria-label="Increase quantity">
        <Plus className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

export function CartDrawer() {
  const { cart, isCartOpen, closeCart, updateQuantity, removeItem } = useStore();
  const router = useRouter();

  useEffect(() => {
    if (!isCartOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeCart();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isCartOpen, closeCart]);

  if (!isCartOpen) return null;

  const groups = groupByVendor(cart);
  const subtotal = cart.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const shipping = shippingFor(subtotal);
  const toFree = FREE_SHIPPING_THRESHOLD + 1 - subtotal;

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-ink/40" onClick={closeCart} />
      <aside role="dialog" aria-modal="true" aria-label="Your bag" className="absolute inset-y-0 right-0 w-full max-w-[420px] bg-white shadow-panel flex flex-col">
        <div className="h-16 px-5 flex items-center justify-between border-b border-line shrink-0">
          <h2 className="text-[17px] font-semibold">
            Your bag <span className="text-ink-3 font-normal num">({cart.reduce((s, i) => s + i.quantity, 0)})</span>
          </h2>
          <button onClick={closeCart} className="btn btn-ghost btn-icon btn-sm" aria-label="Close bag">
            <X className="w-4 h-4" />
          </button>
        </div>

        {cart.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center px-8">
            <p className="text-[15px] font-medium">Your bag is empty</p>
            <p className="text-sm text-ink-3 mt-1.5">Add products from any store — they all check out together.</p>
            <button onClick={closeCart} className="btn btn-secondary mt-5">
              Continue shopping
            </button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto">
              {groups.length > 1 && (
                <p className="px-5 py-3 text-[13px] text-ink-3 bg-paper border-b border-line">
                  Ships as {groups.length} packages — each store sends its items separately.
                </p>
              )}
              {groups.map((g) => (
                <section key={g.vendorId} className="px-5 py-4 border-b border-line">
                  <h3 className="font-sans text-[13px] font-medium text-ink-3 mb-3 tracking-normal">From {g.vendorName}</h3>
                  <ul className="space-y-4">
                    {g.items.map((item) => (
                      <li key={item.productId} className="flex gap-3.5">
                        <Link href={`/product/${item.productId}`} onClick={closeCart} className="w-[72px] h-[72px] rounded-md bg-tile overflow-hidden shrink-0">
                          {item.imageUrl && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={item.imageUrl} alt="" className="w-full h-full object-cover" />
                          )}
                        </Link>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-ink leading-snug line-clamp-2">{item.name}</p>
                          <p className="num text-sm font-semibold mt-1">{lkr(item.unitPrice * item.quantity)}</p>
                          <div className="flex items-center gap-3 mt-2">
                            <QuantityStepper value={item.quantity} onChange={(n) => updateQuantity(item.productId, n)} />
                            <button onClick={() => removeItem(item.productId)} className="text-[13px] text-ink-3 hover:text-critical">
                              Remove
                            </button>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>

            <div className="px-5 py-4 border-t border-line space-y-3 shrink-0">
              {shipping > 0 && (
                <p className="text-[13px] text-ink-3">
                  Add <span className="num font-medium text-ink">{lkr(toFree)}</span> more for free delivery.
                </p>
              )}
              <dl className="num text-sm space-y-1.5">
                <div className="flex justify-between text-ink-2">
                  <dt>Subtotal</dt>
                  <dd>{lkr(subtotal)}</dd>
                </div>
                <div className="flex justify-between text-ink-2">
                  <dt>Delivery</dt>
                  <dd>{shipping === 0 ? "Free" : lkr(shipping)}</dd>
                </div>
                <div className="flex justify-between text-[15px] font-semibold pt-2 border-t border-line">
                  <dt>Total</dt>
                  <dd>{lkr(subtotal + shipping)}</dd>
                </div>
              </dl>
              <button
                onClick={() => {
                  closeCart();
                  router.push("/checkout");
                }}
                className="btn btn-primary btn-lg w-full"
              >
                Check out
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
