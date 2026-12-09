"use client";
/**
 * ADD for a used book. Used books live in their own database, so the cart line
 * carries source 'usedbooks' (ids collide with Kitabwalah ids). The shared cart
 * store has no used-book add yet, so this posts the line (as the app's
 * useUsedBookCart does) and then refreshes the store; quantity changes go
 * through the store's setQty/remove with source 'usedbooks'.
 */
import { useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { cn } from "@/lib/format";
import { Icon } from "@/components/ui/Icon";
import { toast } from "@/components/ui/Toast";

// slop-ok[copy-us-spelling]: Indian English, the site calls it the cart everywhere
export function UsedAddButton({ id, title, inStock, compact = true, className }: { id: number; title: string; inStock: boolean; compact?: boolean; className?: string }) {
  const qty = useCart((s) => s.lines.find((l) => l.productId === id && l.source === "usedbooks")?.quantity ?? 0);
  const [busy, setBusy] = useState(false);
  const h = compact ? "h-8 w-16 sm:w-[72px] text-[12px]" : "h-12 min-w-[160px] text-[16px]";

  const run = async (fn: () => Promise<unknown>) => {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      toast.error(errorMessage(e, "Could not update your cart."));
    } finally {
      setBusy(false);
    }
  };

  if (!inStock) {
    return <span className={cn("inline-flex items-center justify-center rounded-sm px-1 text-[12px] font-semibold text-bad", h, className)}>Out of stock</span>;
  }

  if (qty === 0) {
    return (
      <button
        type="button"
        aria-label={`Add ${title} to cart`}
        aria-busy={busy || undefined}
        onClick={() => {
          if (!useAuth.getState().token) {
            useAuth.getState().openLogin("Log in to add used books to your cart.");
            return;
          }
          run(async () => {
            await api("/cart/items", { method: "POST", body: { productId: id, quantity: 1, source: "usedbooks" } });
            await useCart.getState().refresh();
            toast.ok("Added to cart");
          });
        }}
        className={cn("inline-flex items-center justify-center rounded-sm border border-ok bg-[#f3fbf6] font-bold tracking-[0.02em] text-ok transition-[background-color,transform] duration-150 hover:bg-ok-ground active:scale-[.92]", h, className)}
      >
        ADD
      </button>
    );
  }

  return (
    <div className={cn("inline-flex items-center rounded-sm bg-ok font-bold text-surface", h, className)} aria-busy={busy || undefined}>
      <button type="button" className="grid h-full flex-1 place-items-center px-2" aria-label="Decrease quantity" onClick={() => run(() => useCart.getState().setQty(id, qty - 1, "usedbooks"))}>
        <Icon name="minus" size={14} strokeWidth={2.5} />
      </button>
      <span className="min-w-[1.5em] text-center tabular-nums" aria-live="polite">
        {qty}
      </span>
      <button type="button" className="grid h-full flex-1 place-items-center px-2" aria-label="Increase quantity" onClick={() => run(() => useCart.getState().setQty(id, qty + 1, "usedbooks"))}>
        <Icon name="plus" size={14} strokeWidth={2.5} />
      </button>
    </div>
  );
}
