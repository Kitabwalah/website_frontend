"use client";
/** Choices shared by /cart and /checkout (kept for the browser session):
 *  the delivery address, standard or same-day, the typed coupon and the
 *  payment method. Payment is never pre-selected. */
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useCart } from "@/lib/cart";
import { useAuth } from "@/lib/auth";
import { ordersApi, type DeliveryOption, type PaymentMethod, type QuoteInput } from "./commerce";

/** "partial_cod" pays an advance online through Razorpay (paymentMethod razorpay + partialCod). */
export type PayChoice = "online" | "cod" | "partial_cod" | "wallet";

interface CheckoutState {
  addressId: number | null;
  deliveryOption: DeliveryOption;
  couponCode: string | null;
  pay: PayChoice | null;
  set: (p: Partial<Pick<CheckoutState, "addressId" | "deliveryOption" | "couponCode" | "pay">>) => void;
}

export const useCheckout = create<CheckoutState>()(
  persist(
    (set) => ({
      addressId: null,
      deliveryOption: "standard",
      couponCode: null,
      pay: null,
      set: (p) => set(p),
    }),
    { name: "kw-checkout", storage: createJSONStorage(() => sessionStorage), partialize: (s) => ({ addressId: s.addressId, deliveryOption: s.deliveryOption, couponCode: s.couponCode, pay: s.pay }) },
  ),
);

export function payToBackend(pay: PayChoice | null): { paymentMethod: PaymentMethod; partialCod?: boolean; useWallet?: boolean } {
  switch (pay) {
    case "cod":
      return { paymentMethod: "cod" };
    case "partial_cod":
      return { paymentMethod: "razorpay", partialCod: true };
    case "wallet":
      return { paymentMethod: "wallet", useWallet: true };
    default:
      // No choice yet: priced as online, like the app's cart before a method is picked
      return { paymentMethod: "razorpay" };
  }
}

/** POST /orders/quote for the current cart + choices. Disabled until there is an address and a signed-in cart. */
export function useQuote(input: { addressId: number | null; deliveryOption: DeliveryOption; couponCode: string | null; pay: PayChoice | null; autoCouponCode?: string | null }) {
  const token = useAuth((s) => s.token);
  const version = useCart((s) => s.version);
  const hasLines = useCart((s) => (s.server?.items.length ?? 0) > 0);
  const enabled = !!token && hasLines && !!input.addressId;
  const body: QuoteInput | null = input.addressId
    ? {
        deliveryAddressId: input.addressId,
        ...payToBackend(input.pay),
        couponCode: input.couponCode ?? undefined,
        autoCouponCode: input.autoCouponCode ?? undefined,
        deliveryOption: input.deliveryOption,
      }
    : null;
  return useQuery({
    queryKey: ["quote", body, version],
    queryFn: () => ordersApi.quote(body as QuoteInput),
    enabled,
    placeholderData: keepPreviousData,
    retry: false,
    staleTime: 15_000,
  });
}
