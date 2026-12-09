import type { Metadata } from "next";
import { Container } from "@/components/ui/primitives";
import { ServiceHero } from "@/components/services/ui";
import { QuoteView } from "@/components/business/QuoteView";

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await params;
  return {
    title: `Quote ${code}`,
    description: "View your Kitabwalah for Business quote and accept it online.",
    alternates: { canonical: `/business/quote/${code}` },
    robots: { index: false, follow: false },
  };
}

export default async function QuotePage({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ t?: string }> }) {
  const [{ code }, { t }] = await Promise.all([params, searchParams]);
  return (
    <>
      <ServiceHero tone="brand" compact title="Your quote" intro="Check the items and prices, then accept when you are ready." />
      <Container className="max-w-[820px] py-6 md:py-8">
        <QuoteView code={code} token={typeof t === "string" ? t : ""} />
      </Container>
    </>
  );
}
