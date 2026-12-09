"use client";
/** Client pieces for the public /gift-cards page. */
import { useAuth } from "@/lib/auth";
import { useHydrated } from "@/lib/useHydrated";
import { Button } from "@/components/checkout/kit";
import { RedeemGiftCard } from "./Money";

export { BuyGiftCard } from "./Money";

export function RedeemGiftCardPanel() {
  const hydrated = useHydrated();
  const token = useAuth((s) => s.token);
  const openLogin = useAuth((s) => s.openLogin);
  return (
    /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
    <section className="h-fit rounded-lg bg-surface p-5">
      <h2 className="text-[17px] font-semibold">Got a gift card?</h2>
      <p className="mt-1 text-[13px] text-ink-3">Redeem the code to add the balance to your wallet.</p>
      <div className="mt-3">
        {hydrated && token ? (
          <RedeemGiftCard />
        ) : (
          <Button variant="secondary" onClick={() => openLogin("Log in to redeem your gift card.")}>
            Log in to redeem
          </Button>
        )}
      </div>
    </section>
  );
}
