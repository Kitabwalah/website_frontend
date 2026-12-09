import type { Metadata } from "next";
import { Container } from "@/components/ui/primitives";
import { PageTitle } from "@/components/services/ui";
import { SellHub } from "@/components/services/reseller/SellHub";

export const metadata: Metadata = {
  title: "Sell on Kitabwalah: become a reseller or vendor",
  description: "Sell your used books on Kitabwalah as a verified reseller, or join as a vendor if you run a bookshop or publish books.",
  alternates: { canonical: "/sell" },
};

export default function SellPage() {
  return (
    <Container className="py-6">
      <PageTitle title="Sell on Kitabwalah" />
      <SellHub />
    </Container>
  );
}
