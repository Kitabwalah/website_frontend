import type { Metadata } from "next";
import { Container } from "@/components/ui/primitives";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { ServiceHero, SubNav } from "@/components/services/ui";
import { r20 } from "@/components/services/shape";
import { AdArt, BusinessHeroArt, EnterpriseArt, SchoolArt, SellArt } from "@/components/business/art";
import { BUSINESS_NAV, Section, SegmentCard, Steps } from "@/components/business/Blocks";
import { SCHOOL_AREAS } from "@/components/business/lib";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Kitabwalah for Business: schools, companies, sellers and advertisers",
    description: "Uniforms, books, stationery and more for schools. Bulk orders for companies. Sell on Kitabwalah or advertise with us. Send a request and get a quote.",
    alternates: { canonical: "/business" },
  };
}

export default function BusinessPage() {
  return (
    <>
      <ServiceHero
        tone="brand"
        title="Kitabwalah for Business"
        intro="Schools, companies, sellers and advertisers can work with us in one place. Tell us what you need and we send you a quote."
        art={<BusinessHeroArt />}
        actions={
          <>
            <ButtonLink href="/business/request" size="lg" glow>Send a request</ButtonLink>
            <ButtonLink href="/business/schools" size="lg" variant="secondary">See school solutions</ButtonLink>
          </>
        }
      >
        <div className="mt-6 flex justify-center md:hidden" aria-hidden><BusinessHeroArt /></div>
      </ServiceHero>

      <Container className="py-6 md:py-8">
        <SubNav items={BUSINESS_NAV} current="/business" />

        <Section id="business-segments" title="Who is it for">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <SegmentCard href="/business/schools" title="Schools" body="Uniforms, books, stationery, furniture, IT and more for your school." tint="bg-print-tint" art={<SchoolArt />} />
            <SegmentCard href="/business/enterprise" title="Enterprises" body="Bulk books, gifting, printing and office supplies for your organisation." tint="bg-request-tint" art={<EnterpriseArt />} />
            <SegmentCard href="/business/sell" title="Sell on Kitabwalah" body="Register as a vendor, or sell used books as a reseller." tint="bg-used-tint" art={<SellArt />} />
            <SegmentCard href="/business/advertise" title="Advertise" body="Home ad slots, sponsored products and brand tiles." tint="bg-sameday-tint" art={<AdArt />} />
          </div>
        </Section>

        <Section id="business-how" title="How it works">
          <Steps
            items={[
              { title: "Send a request", body: "Pick items from our lists or describe what you need. It takes a few minutes." },
              { title: "Get a quote", body: "We send a priced quote by email and WhatsApp, with a quote code." },
              { title: "Accept and order", body: "Open the quote on this website, accept it, and we take the order forward." },
            ]}
          />
        </Section>

        <Section id="business-schools" title="School solutions" sub="One team for what a school buys. The full list is on the schools page.">
          <div className={`${r20} grid gap-6 bg-surface p-5 sm:p-7 md:grid-cols-[minmax(0,1fr)_auto] md:items-center`}>
            <ul className="grid gap-x-6 gap-y-2.5 text-[15px] text-ink-2 sm:grid-cols-2">
              {SCHOOL_AREAS.slice(0, 10).map((a) => (
                <li key={a} className="flex items-start gap-2.5"><Icon name="check" size={16} strokeWidth={2.5} className="mt-1 shrink-0 text-ok" />{a}</li>
              ))}
            </ul>
            <div className="flex flex-col items-start gap-4 md:items-center">
              <SchoolArt className="hidden md:block" />
              <ButtonLink href="/business/schools" variant="dark">Browse school solutions</ButtonLink>
            </div>
          </div>
        </Section>

        <section data-track-section="business-cta" className={`mt-10 flex flex-col items-start gap-4 ${r20} bg-brand-tint p-6 sm:flex-row sm:items-center sm:justify-between md:mt-14 md:p-8`}>
          <div>
            <h2 className="text-[24px] font-bold leading-[30px] text-ink">Ready to ask for a quote?</h2>
            <p className="mt-1 text-[15px] text-ink-2">Send your request. We reply by email or WhatsApp.</p>
          </div>
          <ButtonLink href="/business/request" size="lg" variant="dark">Send a request</ButtonLink>
        </section>
      </Container>
    </>
  );
}
