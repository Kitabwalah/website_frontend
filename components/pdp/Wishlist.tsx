"use client";
/** Wishlist heart: GET/POST/DELETE /users/wishlist (login required). */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, errorMessage } from "@/lib/api";
import { requireLogin, useAuth } from "@/lib/auth";
import { cn } from "@/lib/format";
import { track } from "@/lib/analytics";
import { toast } from "@/components/ui/Toast";
import { Icon } from "@/components/ui/Icon";
import { iconBtn, kitStyles } from "@/components/checkout/kit";

interface Row {
  productId?: number;
  product?: { id?: number };
  id?: number;
}

export function useWishlistIds() {
  const token = useAuth((s) => s.token);
  return useQuery({
    queryKey: ["wishlist-ids", token],
    enabled: !!token,
    staleTime: 60_000,
    queryFn: async () => {
      const r = await api<{ items?: Row[]; wishlist?: Row[] } | Row[]>("/users/wishlist", { query: { page: 1, limit: 100 } });
      const rows = Array.isArray(r) ? r : r.items ?? r.wishlist ?? [];
      return new Set(rows.map((x) => Number(x.productId ?? x.product?.id ?? 0)).filter(Boolean));
    },
  });
}

export function WishlistButton({ productId, title, className, material = false }: { productId: number; title: string; className?: string; material?: boolean }) {
  const token = useAuth((s) => s.token);
  const qc = useQueryClient();
  const ids = useWishlistIds();
  const saved = !!token && !!ids.data?.has(productId);
  const m = useMutation({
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
      toast.ok(add ? "Saved to your wishlist" : "Removed from your wishlist");
    },
    onError: (e) => toast.error(errorMessage(e, "Could not update your wishlist.")),
  });
  return (
    <button
      type="button"
      onClick={() => {
        if (!requireLogin("Log in to save books to your wishlist.")) return;
        m.mutate(!saved);
      }}
      disabled={m.isPending}
      aria-pressed={saved}
      aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
      className={iconBtn(material, 40, cn(saved ? "text-bad" : "text-ink", className))}
    >
      <Icon key={saved ? "on" : "off"} name="heart" size={20} fill={saved ? "currentColor" : "none"} className={saved ? kitStyles.pop : undefined} />
    </button>
  );
}
