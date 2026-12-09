import type { Metadata } from "next";
import { Container } from "@/components/ui/primitives";
import { GiftCardBuy } from "@/components/profile/GiftCards";

export const metadata: Metadata = {
  title: "Gift cards",
  description: "Buy a Kitabwalah gift card from ₹100 to ₹10,000 and send it to anyone. The code adds the amount to their Kitabwalah wallet.",
  alternates: { canonical: "/gift-cards" },
};

export default function Page() {
  return (
    <Container className="py-4 lg:py-6">
      <GiftCardBuy />
    </Container>
  );
}
