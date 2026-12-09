import type { Metadata } from "next";
import { Container } from "@/components/ui/primitives";
import { ServiceHero } from "@/components/services/ui";
import { SellHub } from "@/components/services/reseller/SellHub";

export const metadata: Metadata = {
  title: "Sell on Kitabwalah: become a reseller or vendor",
  description: "Sell your used books on Kitabwalah as a verified reseller, or join as a vendor if you run a bookshop or publish books.",
  alternates: { canonical: "/sell" },
};

export default function SellPage() {
  return (
    <>
      <ServiceHero tone="used" compact title="Sell on Kitabwalah" intro="Sell your used books as a verified reseller, or join as a vendor if you run a bookshop or publish books." />
      <Container className="py-6 md:py-8">
        <SellHub />
      </Container>
    </>
  );
}
