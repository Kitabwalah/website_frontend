import type { Metadata } from "next";
import { Container } from "@/components/ui/primitives";
import { ServiceHero, SubNav } from "@/components/services/ui";
import { SchoolArt } from "@/components/business/art";
import { BUSINESS_NAV } from "@/components/business/Blocks";
import { CatalogView } from "@/components/business/CatalogView";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Solutions for schools: uniforms, books, stationery and more",
    description: "Choose items for your school, add quantities and send one request. We reply with a quote by email and WhatsApp.",
    alternates: { canonical: "/business/schools" },
  };
}

export default function Page() {
  return (
    <>
      <ServiceHero tone="print" compact title="Everything your school buys" intro="Pick what you need and how many. Send one request and we reply with a quote." art={<SchoolArt />}>
        <div className="mt-5 flex justify-center md:hidden" aria-hidden><SchoolArt /></div>
      </ServiceHero>
      <Container className="py-6 md:py-8">
        <SubNav items={BUSINESS_NAV} current="/business/schools" />
        <CatalogView slug="school" />
      </Container>
    </>
  );
}
