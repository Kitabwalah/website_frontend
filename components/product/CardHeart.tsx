"use client";
/**
 * Wishlist heart on a product cover (brief v3 §10.3): a 32px control-material
 * circle; saving fills it red with a bouncy pop (§11.2 heart). Uses the same
 * /users/wishlist endpoints and cache as the product page heart.
 */
import { m } from "motion/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api, errorMessage } from "@/lib/api";
import { requireLogin, useAuth } from "@/lib/auth";
import { track } from "@/lib/analytics";
import { toast } from "@/components/ui/Toast";
import { Icon } from "@/components/ui/Icon";
import { useWishlistIds } from "@/components/pdp/Wishlist";
import { spring } from "@/components/motion/tokens";
import { cn } from "@/lib/format";

export function CardHeart({ productId, title }: { productId: number; title: string }) {
  const token = useAuth((s) => s.token);
  const qc = useQueryClient();
  const ids = useWishlistIds();
  const saved = !!token && !!ids.data?.has(productId);
  const mut = useMutation({
    mutationFn: async (add: boolean) => {
      if (add) await api("/users/wishlist", { method: "POST", body: { productId } });
      else await api(`/users/wishlist/${productId}`, { method: "DELETE" });
      return add;
    },
    onSuccess: (add) => {
      qc.setQueryData<Set<number>>(["wishlist-ids", token], (prev) => {
        const next = new Set(prev ?? []);
        if (add) next.add(productId);
        else next.delete(productId);
        return next;
      });
      if (add) track("add_to_wishlist", { item_id: productId, item_name: title });
      toast.show({ text: add ? "Saved to your wishlist" : "Removed from your wishlist", action: add ? { label: "View", href: "/account/wishlist" } : undefined });
    },
    onError: (e) => toast.error(errorMessage(e, "Could not update your wishlist.")),
  });
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        if (!requireLogin("Log in to save books to your wishlist.")) return;
        mut.mutate(!saved);
      }}
      disabled={mut.isPending}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${title} from wishlist` : `Save ${title} to wishlist`}
      className={cn("material-control absolute right-1.5 top-1.5 z-10 grid h-8 w-8 place-items-center circle transition-colors before:absolute before:-inset-1.5 before:content-['']", saved ? "text-bad" : "text-ink-2 hover:text-ink")}
    >
      <m.span key={saved ? "on" : "off"} initial={saved ? { scale: 0.8 } : false} animate={{ scale: 1 }} transition={saved ? spring.bouncy : spring.press} className="grid">
        <Icon name="heart" size={17} strokeWidth={2} filled={saved} />
      </m.span>
    </button>
  );
}
