import type { Metadata } from "next";
import { Container } from "@/components/ui/primitives";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { ServiceHero, SubNav } from "@/components/services/ui";
import { r16, r20 } from "@/components/services/shape";
import { SellArt } from "@/components/business/art";
import { BUSINESS_NAV, Section } from "@/components/business/Blocks";
import { RequestPanel } from "@/components/business/RequestForm";
import { Mascot } from "@/components/assistant/Mascot";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Sell on Kitabwalah: vendors and resellers",
    description: "Run a bookshop or publish books? Register as a vendor. Want to sell used books? Join the reseller hub.",
    alternates: { canonical: "/business/sell" },
  };
}

export default function SellPage() {
  return (
    <>
      <ServiceHero tone="used" compact title="Sell on Kitabwalah" intro="Two ways to sell with us, depending on what you sell." art={<SellArt />}>
        <div className="mt-5 flex justify-center md:hidden" aria-hidden><SellArt /></div>
      </ServiceHero>
      <Container className="py-6 md:py-8">
        <SubNav items={BUSINESS_NAV} current="/business/sell" />
        <div className="grid gap-3 md:grid-cols-2" data-track-section="business-sell-paths">
          <article className={`${r20} flex flex-col bg-surface p-5 sm:p-6`}>
            <span className={`grid h-14 w-14 place-items-center ${r16} bg-used-tint text-used-deep`}><Icon name="store" size={26} /></span>
            <h2 className="mt-4 text-[22px] font-bold leading-7 text-ink">Vendor</h2>
            <p className="mt-1.5 flex-1 text-[15px] leading-[22px] text-ink-2">For bookshops, publishers and stationery sellers. Register on the vendor portal, list your products and manage orders there.</p>
            <ButtonLink href="https://vendors.kitabwalah.com" target="_blank" rel="noopener noreferrer" className="mt-5 self-start">Register as a vendor <Icon name="external" size={16} /></ButtonLink>
          </article>
          <article className={`${r20} flex flex-col bg-surface p-5 sm:p-6`}>
            <span className={`grid h-14 w-14 place-items-center ${r16} bg-brand-tint text-ink`}><Icon name="recycle" size={26} /></span>
            <h2 className="mt-4 text-[22px] font-bold leading-7 text-ink">Reseller</h2>
            <p className="mt-1.5 flex-1 text-[15px] leading-[22px] text-ink-2">For people who sell used books. Join with your Kitabwalah account, list books and track your orders.</p>
            <ButtonLink href="/sell" variant="dark" className="mt-5 self-start">Open the reseller hub</ButtonLink>
          </article>
        </div>
        <Section id="business-sell-help" title="Not sure which one fits?" sub="Tell us about your business and we will point you the right way.">
          <div className="grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_auto]">
            <RequestPanel title="Talk to our team" lockSegment="seller" source="business_sell_page" showItems={false} messageLabel="What do you sell?" />
            <div className="hidden justify-center md:flex" aria-hidden><Mascot size={120} /></div>
          </div>
        </Section>
      </Container>
    </>
  );
}
