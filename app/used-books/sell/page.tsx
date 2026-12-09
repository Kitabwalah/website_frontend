import type { Metadata } from "next";
import { Container } from "@/components/ui/primitives";
import { PageTitle } from "@/components/services/ui";
import { SellDonate } from "@/components/services/usedbooks/SellDonate";

export const metadata: Metadata = {
  title: "Sell or donate your used books",
  description: "List your used books for sale on Kitabwalah as a verified reseller, or donate books you no longer need with a free pickup from your address.",
  alternates: { canonical: "/used-books/sell" },
};

export default async function SellUsedBooksPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  return (
    <Container className="py-6">
      <PageTitle title="Sell or donate your books" intro="Turn books you have finished with into money, or pass them on to students who need them." />
      <SellDonate initialTab={tab === "donate" ? "donate" : "sell"} />
    </Container>
  );
}
