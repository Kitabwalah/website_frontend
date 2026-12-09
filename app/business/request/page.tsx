import type { Metadata } from "next";
import { Container } from "@/components/ui/primitives";
import { ServiceHero } from "@/components/services/ui";
import { BusinessHeroArt } from "@/components/business/art";
import { RequestPanel } from "@/components/business/RequestForm";
import { isSegment } from "@/components/business/lib";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Send a request",
    description: "Tell us what your school or company needs. We reply with a quote by email and WhatsApp.",
    alternates: { canonical: "/business/request" },
  };
}

export default async function RequestPage({ searchParams }: { searchParams: Promise<{ segment?: string }> }) {
  const { segment } = await searchParams;
  return (
    <>
      <ServiceHero tone="brand" compact title="Send a request" intro="Tell us what you need. We reply with a quote by email and WhatsApp." art={<BusinessHeroArt />} />
      <Container className="max-w-[820px] py-6 md:py-8">
        <RequestPanel title="Your details" sub="We use these only to prepare and send your quote." initialSegment={isSegment(segment) ? segment : null} source="business_request_page" />
      </Container>
    </>
  );
}
