"use client";
/**
 * ADD that morphs into a − n + stepper (brief v3 §10.3 / §11.2 add-to-cart,
 * app CartStepper). The box keeps its size so nothing shifts. On the first
 * add: press pop, a copy of the cover flies to the cart, the cart bumps, and
 * on desktop (no View-cart pill) a toast offers "View cart".
 */
import { AnimatePresence, m } from "motion/react";
import { useRef, useState } from "react";
import { useCart, type LocalLine } from "@/lib/cart";
import { errorMessage } from "@/lib/api";
import { toast } from "@/components/ui/Toast";
import { Icon } from "@/components/ui/Icon";
import { NumberRoll } from "@/components/motion/NumberRoll";
import { launchCartFlight } from "@/components/motion/cartFx";
import { ms, spring } from "@/components/motion/tokens";
import { cn, productImage } from "@/lib/format";
import { track } from "@/lib/analytics";

export function AddToCartButton({ product, compact = false, className }: { product: NonNullable<LocalLine["product"]>; compact?: boolean; className?: string }) {
  const qty = useCart((s) => s.lines.find((l) => l.productId === product.id)?.quantity ?? 0);
  const add = useCart((s) => s.add);
  const setQty = useCart((s) => s.setQty);
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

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

  // Card: 64x32 on phones, 72x32 from sm. Page (PDP): 44 tall, 140 wide.
  // slop-ok[rounded]: brief v3 §6.1 r-sm on ADD and the card stepper, r-md on the large one
  const box = compact ? "h-8 w-16 sm:w-[72px] rounded-sm text-[13px]" : "h-11 w-[140px] rounded-md text-[15px]";

  if (!product.inStock) {
    return <span className={cn("inline-flex items-center text-[12px] font-semibold text-bad", compact ? "h-8" : "h-11", className)}>Out of stock</span>;
  }

  const onAdd = () => {
    const from = ref.current?.closest("article")?.querySelector("[data-fly-src]") ?? ref.current;
    const shown = from?.querySelector("img")?.currentSrc;
    launchCartFlight(from, shown || productImage(product, "thumbnail"));
    void run(async () => {
      await add(product.id, 1, product);
      track("add_to_cart", { item_id: product.id, item_name: product.title, value: Number(product.cityPrice ?? product.effectivePrice) });
      if (window.matchMedia("(min-width: 768px)").matches) toast.show({ text: "Added to cart", action: { label: "View cart", href: "/cart" } });
    });
  };

  return (
    <m.div ref={ref} whileTap={{ scale: 0.92 }} transition={spring.bouncy} className={cn("relative inline-block shrink-0 font-bold", box, className)} aria-busy={busy || undefined}>
      <AnimatePresence initial={false} mode="popLayout">
        {qty === 0 ? (
          <m.button
            key="add"
            type="button"
            onClick={onAdd}
            aria-label={`Add ${product.title} to cart`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: ms.fast }}
            // slop-ok[rounded]: brief v3 §6.1 r-sm / r-md
            className={cn("hit-44 absolute inset-0 grid place-items-center border border-ok bg-ok-tint tracking-[0.02em] text-ok transition-colors hover:bg-ok-ground", compact ? "rounded-sm" : "rounded-md")}
          >
            ADD
          </m.button>
        ) : (
          <m.div
            key="stepper"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={spring.bouncy}
            // slop-ok[rounded]: brief v3 §6.1 r-sm / r-md
            className={cn("absolute inset-0 flex items-center bg-ok-fill text-surface", compact ? "rounded-sm" : "rounded-md")}
          >
            <button type="button" className="hit-44 grid h-full flex-1 place-items-center" aria-label="Decrease quantity" onClick={() => run(() => setQty(product.id, qty - 1))}>
              <Icon name={qty === 1 && !compact ? "trash" : "minus"} size={compact ? 14 : 16} strokeWidth={2.5} />
            </button>
            <span className="min-w-[1.4em] text-center" aria-live="polite">
              <NumberRoll value={qty} />
            </span>
            <button type="button" className="hit-44 grid h-full flex-1 place-items-center" aria-label="Increase quantity" onClick={() => run(() => setQty(product.id, qty + 1))}>
              <Icon name="plus" size={compact ? 14 : 16} strokeWidth={2.5} />
            </button>
          </m.div>
        )}
      </AnimatePresence>
    </m.div>
  );
}
