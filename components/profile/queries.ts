"use client";
/** Shared account queries, so the header, side nav and profile page read one cache. */
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { useHydrated } from "@/lib/useHydrated";
import { ordersApi } from "@/components/checkout/commerce";
import { donationsSummaryApi, profileApi, referralsApi, unreadApi, walletApi, wishlistApi } from "@/components/account/accountApi";

const ACTIVE = ["pending", "confirmed", "processing", "shipped", "out_for_delivery"];

function useSignedIn() {
  const hydrated = useHydrated();
  const token = useAuth((s) => s.token);
  return hydrated && !!token;
}

export function useProfile() {
  const on = useSignedIn();
  return useQuery({ queryKey: ["profile"], queryFn: profileApi.get, enabled: on, staleTime: 60_000 });
}

/** Live balance (GET /users/wallet?limit=1). Lives under ["wallet"] so any wallet refresh updates it. */
export function useWalletBalance() {
  const on = useSignedIn();
  return useQuery({
    queryKey: ["wallet", "balance"],
    queryFn: async () => Number((await walletApi.get({ page: 1, limit: 1 })).balance),
    enabled: on,
    staleTime: 30_000,
  });
}

export function useWishlistCount() {
  const on = useSignedIn();
  return useQuery({ queryKey: ["wishlist", "count"], queryFn: async () => (await wishlistApi.list(1)).total, enabled: on, staleTime: 60_000 });
}

/** Total orders (from the API's own total) and how many of the latest 20 are still on their way. */
export function useOrderSummary() {
  const on = useSignedIn();
  return useQuery({
    queryKey: ["orders", "summary"],
    queryFn: async () => {
      const d = await ordersApi.list({ page: 1, limit: 20 });
      return { total: d.total ?? d.orderCount ?? d.orders.length, active: d.orders.filter((o) => ACTIVE.includes(o.status)).length };
    },
    enabled: on,
    staleTime: 60_000,
  });
}

export function useBooksDonated() {
  const on = useSignedIn();
  return useQuery({ queryKey: ["donations", "total"], queryFn: donationsSummaryApi.total, enabled: on, staleTime: 5 * 60_000, retry: false });
}

export function useReferralSummary() {
  const on = useSignedIn();
  return useQuery({ queryKey: ["referrals"], queryFn: referralsApi.summary, enabled: on, staleTime: 5 * 60_000, retry: false });
}

export function useUnreadCount() {
  const on = useSignedIn();
  return useQuery({ queryKey: ["notifications", "unread"], queryFn: unreadApi.count, enabled: on, staleTime: 60_000, retry: false });
}
