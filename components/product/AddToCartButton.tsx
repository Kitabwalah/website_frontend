"use client";
import { useState } from "react";
import { useCart, type LocalLine } from "@/lib/cart";
import { errorMessage } from "@/lib/api";
import { toast } from "@/components/ui/Toast";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/format";
import { track } from "@/lib/analytics";

/** Blinkit-style ADD that turns into a − qty + stepper. */
export function AddToCartButton({ product, compact = false, className }: { product: NonNullable<LocalLine["product"]>; compact?: boolean; className?: string }) {
  const qty = useCart((s) => s.lines.find((l) => l.productId === product.id)?.quantity ?? 0);
  const add = useCart((s) => s.add);
  const setQty = useCart((s) => s.setQty);
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<void>) => {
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

  const h = compact ? "h-8" : "h-11";

  if (!product.inStock) {
    return (
      <span className={cn("inline-flex items-center rounded-sm border border-line px-2.5 text-[12px] font-semibold text-ink-4", h, className)}>
        Sold out
      </span>
    );
  }

  if (qty === 0) {
    return (
      <button
        type="button"
        onClick={() =>
          run(async () => {
            await add(product.id, 1, product);
            track("add_to_cart", { item_id: product.id, item_name: product.title, value: Number(product.cityPrice ?? product.effectivePrice) });
          })
        }
        aria-label={`Add ${product.title} to cart`}
        className={cn(
          "inline-flex items-center justify-center rounded-sm border border-ok bg-ok-ground font-bold text-ok transition-colors hover:bg-ok hover:text-surface",
          compact ? "hit-44 h-8 min-w-[64px] px-3 text-[13px]" : "h-11 min-w-[140px] px-6 text-[15px]",
          className,
        )}
      >
        ADD
      </button>
    );
  }

  return (
    <div
      className={cn("inline-flex items-center rounded-sm bg-ok font-bold text-surface", h, compact ? "min-w-[72px] text-[13px]" : "min-w-[140px] text-[15px]", className)}
      aria-busy={busy || undefined}
    >
      <button type="button" className="hit-44 grid h-full flex-1 place-items-center px-2" aria-label="Decrease quantity" onClick={() => run(() => setQty(product.id, qty - 1))}>
        <Icon name="minus" size={compact ? 14 : 16} strokeWidth={2.5} />
      </button>
      <span className="min-w-[1.5em] text-center tabular-nums" aria-live="polite">{qty}</span>
      <button type="button" className="hit-44 grid h-full flex-1 place-items-center px-2" aria-label="Increase quantity" onClick={() => run(() => setQty(product.id, qty + 1))}>
        <Icon name="plus" size={compact ? 14 : 16} strokeWidth={2.5} />
      </button>
    </div>
  );
}
