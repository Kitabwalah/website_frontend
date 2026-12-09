"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useCart, type LocalLine } from "@/lib/cart";
import { errorMessage } from "@/lib/api";
import { track } from "@/lib/analytics";
import { cn } from "@/lib/format";
import { AddToCartButton } from "@/components/product/AddToCartButton";
import { toast } from "@/components/ui/Toast";
import { Icon } from "@/components/ui/Icon";

type Snap = NonNullable<LocalLine["product"]>;

export function BuyNowButton({ product, className }: { product: Snap; className?: string }) {
  const router = useRouter();
  const inCart = useCart((s) => s.lines.some((l) => l.productId === product.id));
  const add = useCart((s) => s.add);
  const [busy, setBusy] = useState(false);
  if (!product.inStock) return null;
  return (
    <button
      type="button"
      disabled={busy}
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
      className={cn("inline-flex h-11 items-center justify-center gap-2 rounded-md bg-brand px-6 text-[15px] font-bold text-brand-ink transition-[background-color,transform] hover:bg-brand-dark active:translate-y-px disabled:opacity-60", className)}
    >
      <Icon name="bolt" size={18} />
      Buy now
    </button>
  );
}

export function BuyActions({ product }: { product: Snap }) {
  return (
    <div className="flex flex-wrap gap-2.5">
      <AddToCartButton product={product} className="flex-1 sm:flex-none" />
      <BuyNowButton product={product} className="flex-1 sm:flex-none" />
    </div>
  );
}

/** Fixed bottom bar on phones so Add / Buy now are always one tap away. */
export function StickyBuyBar({ product, price, mrp }: { product: Snap; price: string; mrp?: string | null }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface px-3 py-2 md:hidden" style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}>
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1 leading-tight">
          <div className="text-[17px] font-bold tabular-nums text-ink">{price}</div>
          {mrp ? <div className="text-[12px] text-ink-4 line-through">{mrp}</div> : null}
        </div>
        <AddToCartButton product={product} className="min-w-[96px]" />
        <BuyNowButton product={product} className="px-4" />
      </div>
    </div>
  );
}
