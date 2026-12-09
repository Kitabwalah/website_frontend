import type { Metadata } from "next";
import { Container } from "@/components/ui/primitives";
import { ServiceHero, SubNav } from "@/components/services/ui";
import { EnterpriseArt } from "@/components/business/art";
import { BUSINESS_NAV } from "@/components/business/Blocks";
import { CatalogView } from "@/components/business/CatalogView";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Bulk orders for companies: gifting, books, printing",
    description: "Corporate gifting, bulk books and stationery, printing, office supplies and custom merchandise. Send a request and get a quote.",
    alternates: { canonical: "/business/enterprise" },
  };
}

export default function Page() {
  return (
    <>
      <ServiceHero tone="request" compact title="Bulk orders for your organisation" intro="Gifting, books, stationery, printing and office supplies. Add items and ask for a quote." art={<EnterpriseArt />}>
        <div className="mt-5 flex justify-center md:hidden" aria-hidden><EnterpriseArt /></div>
      </ServiceHero>
      <Container className="py-6 md:py-8">
        <SubNav items={BUSINESS_NAV} current="/business/enterprise" />
        <CatalogView slug="enterprise" />
      </Container>
    </>
  );
}
