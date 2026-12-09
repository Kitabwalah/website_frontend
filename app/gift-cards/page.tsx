import type { Metadata } from "next";
import { Container } from "@/components/ui/primitives";
import { BuyGiftCard, RedeemGiftCardPanel } from "@/components/account/GiftCardPublic";

export const metadata: Metadata = {
  title: "Gift cards",
  description: "Buy a Kitabwalah gift card from ₹100 to ₹10,000 and send it to anyone. The code adds the amount to their Kitabwalah wallet.",
  alternates: { canonical: "/gift-cards" },
};

export default function Page() {
  return (
    <Container className="py-6">
      <div className="mx-auto grid max-w-4xl gap-4 md:grid-cols-[minmax(0,1fr)_320px]">
        {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
        <section className="rounded-lg bg-surface p-5">
          <h1 className="text-[30px] font-bold leading-[36px] tracking-[-0.01em]">Kitabwalah gift cards</h1>
          <p className="mt-1 text-[14px] text-ink-2">
            Pick an amount from ₹100 to ₹10,000. You get a code to share; whoever redeems it gets the amount in their Kitabwalah wallet to spend on Kitabwalah orders.
          </p>
          <div className="mt-5">
            <BuyGiftCard />
          </div>
        </section>
        <RedeemGiftCardPanel />
      </div>
    </Container>
  );
}
