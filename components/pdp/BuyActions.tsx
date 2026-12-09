"use client";
/** PDP buy actions (§13.3): yellow "Add to cart" that becomes a large stepper,
 *  and "Buy now" in ink. A sticky material bar takes over on phones once the
 *  inline buttons scroll out of view (§10.20). */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useCart, MAX_LINE_QTY, type LocalLine } from "@/lib/cart";
import { errorMessage } from "@/lib/api";
import { track } from "@/lib/analytics";
import { cn } from "@/lib/format";
import { toast } from "@/components/ui/Toast";
import { Icon } from "@/components/ui/Icon";
import { Button, kitStyles as s } from "@/components/checkout/kit";
import { Stepper } from "@/components/checkout/kitClient";

type Snap = NonNullable<LocalLine["product"]>;

function useLine(product: Snap) {
  const qty = useCart((st) => st.lines.find((l) => l.productId === product.id)?.quantity ?? 0);
  const add = useCart((st) => st.add);
  const setQty = useCart((st) => st.setQty);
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
  const addOne = () =>
    run(async () => {
      await add(product.id, 1, product);
      track("add_to_cart", { item_id: product.id, item_name: product.title, value: Number(product.cityPrice ?? product.effectivePrice) });
    });
  const change = (n: number) => run(() => setQty(product.id, Math.max(0, n)));
  return { qty, busy, addOne, change, add };
}

export function AddToCart({ product, size = "lg", className }: { product: Snap; size?: "md" | "lg"; className?: string }) {
  const { qty, busy, addOne, change } = useLine(product);
  if (!product.inStock) {
    return (
      /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
      <span className={cn("inline-flex items-center justify-center rounded-md bg-surface-3 px-5 font-semibold text-ink-3", size === "lg" ? "h-[52px] text-[17px]" : "h-11 text-[15px]", className)}>
        Out of stock
      </span>
    );
  }
  if (qty === 0) {
    return (
      <Button size={size} onClick={addOne} loading={busy} className={className} aria-label={`Add ${product.title} to cart`}>
        <Icon name="cart" size={20} />
        Add to cart
      </Button>
    );
  }
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <Stepper qty={qty} max={MAX_LINE_QTY} onChange={change} label={product.title} busy={busy} />
      {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
      <Link href="/cart" className={cn("inline-flex flex-1 items-center justify-center gap-1 rounded-md bg-brand-tint px-3 font-display font-semibold text-ink transition-transform active:scale-[.97]", size === "lg" ? "h-[52px] text-[16px]" : "h-11 text-[15px]")}>
        <span key={qty} className={s.pop}>In cart</span>
        <Icon name="chevronRight" size={16} />
      </Link>
    </div>
  );
}

export function BuyNowButton({ product, className, size = "lg" }: { product: Snap; className?: string; size?: "md" | "lg" }) {
  const router = useRouter();
  const inCart = useCart((st) => st.lines.some((l) => l.productId === product.id));
  const add = useCart((st) => st.add);
  const [busy, setBusy] = useState(false);
  if (!product.inStock) return null;
  return (
    <Button
      variant="dark"
      size={size}
      loading={busy}
      className={className}
      onClick={async () => {
        setBusy(true);
        try {
          if (!inCart) {
            await add(product.id, 1, product);
            track("add_to_cart", { item_id: product.id, item_name: product.title, value: Number(product.cityPrice ?? product.effectivePrice) });
          }
          router.push("/cart");
        } catch (e) {
          toast.error(errorMessage(e, "Could not add this to your cart."));
          setBusy(false);
        }
      }}
    >
      <Icon name="bolt" size={18} />
      Buy now
    </Button>
  );
}

export function BuyActions({ product }: { product: Snap }) {
  return (
    <div id="pdp-buy" className="grid grid-cols-2 gap-3">
      <AddToCart product={product} />
      <BuyNowButton product={product} />
    </div>
  );
}

/** Sticky material bar on phones; shows when the inline buttons leave the view. */
export function StickyBuyBar({ product, price, mrp, off }: { product: Snap; price: string; mrp?: string | null; off?: number }) {
  const [show, setShow] = useState(false);
  const seen = useRef(false);
  useEffect(() => {
    const el = document.getElementById("pdp-buy");
    if (!el || !("IntersectionObserver" in window)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- no observer: keep the bar visible
      setShow(true);
      return;
    }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) seen.current = true;
      setShow(!e.isIntersecting && (seen.current || e.boundingClientRect.top < 0));
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  if (!show) return null;
  return (
    /* slop-ok[shadow]: brief v3 §6.2 elevation (floating layer, control thumb, cta glow or plate hover) */
    <div className={cn("material-bar fixed inset-x-0 bottom-0 z-40 border-t border-[rgba(15,23,42,.08)] px-4 pt-3 shadow-[0_-4px_16px_rgba(15,23,42,.08)] md:hidden", s.barIn)} style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}>
      <div className="flex items-center gap-3">
        <div className="min-w-0 leading-tight">
          <div className="font-display text-[18px] font-bold tabular-nums text-ink">{price}</div>
          {mrp ? (
            <div className="text-[12px]">
              <span className="text-ink-3 line-through">{mrp}</span>
              {off ? <span className="ml-1 font-semibold text-ok">{off}% off</span> : null}
            </div>
          ) : null}
        </div>
        <AddToCart product={product} size="md" className="min-w-0 flex-1" />
        <BuyNowButton product={product} size="md" className="px-4" />
      </div>
    </div>
  );
}
