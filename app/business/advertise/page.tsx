import type { Metadata } from "next";
import { Container } from "@/components/ui/primitives";
import { ServiceHero, SubNav } from "@/components/services/ui";
import { r16, r20 } from "@/components/services/shape";
import { Icon, type IconName } from "@/components/ui/Icon";
import { AdArt } from "@/components/business/art";
import { BUSINESS_NAV, Section } from "@/components/business/Blocks";
import { RequestPanel } from "@/components/business/RequestForm";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Advertise on Kitabwalah: home ad slots, sponsored products, brand tiles",
    description: "Put your brand on the Kitabwalah website and app with home ad slots, sponsored products and brand tiles. Send a request for details.",
    alternates: { canonical: "/business/advertise" },
  };
}

const PLACEMENTS: { icon: IconName; title: string; body: string; tint: string }[] = [
  { icon: "home", title: "Home ad slots", body: "A banner on the Kitabwalah home page, on the website and in the app.", tint: "bg-print-tint text-print" },
  { icon: "star", title: "Sponsored products", body: "Your product shown higher in search results and category pages.", tint: "bg-brand-tint text-ink" },
  { icon: "tag", title: "Brand tiles", body: "A tile with your logo that takes shoppers to all your products.", tint: "bg-request-tint text-request" },
];

export default function AdvertisePage() {
  return (
    <>
      <ServiceHero tone="brand" compact title="Advertise with Kitabwalah" intro="Show your brand to people who are already shopping for books and stationery." art={<AdArt />}>
        <div className="mt-5 flex justify-center md:hidden" aria-hidden><AdArt /></div>
      </ServiceHero>
      <Container className="py-6 md:py-8">
        <SubNav items={BUSINESS_NAV} current="/business/advertise" />
        <Section id="business-placements" title="Where your brand can appear" className="mt-2 md:mt-2">
          <ul className="grid gap-3 md:grid-cols-3">
            {PLACEMENTS.map((p) => (
              <li key={p.title} className={`${r20} bg-surface p-5`}>
                <span className={`grid h-12 w-12 place-items-center ${r16} ${p.tint}`}><Icon name={p.icon} size={24} /></span>
                <h3 className="mt-3 text-[18px] font-semibold leading-6 text-ink">{p.title}</h3>
                <p className="mt-1 text-[15px] leading-[22px] text-ink-2">{p.body}</p>
              </li>
            ))}
          </ul>
        </Section>
        <Section id="business-advertise-request" title="Ask about advertising" sub="Tell us your brand and what you want to promote. We reply with options and rates.">
          <RequestPanel
            title="Send a request"
            lockSegment="advertise"
            source="business_advertise_page"
            showItems={false}
            messageLabel="What would you like to promote?"
            extraChips={{ name: "placement", label: "Placement you are interested in", options: ["Home ad slot", "Sponsored products", "Brand tile", "Not sure yet"] }}
          />
        </Section>
      </Container>
    </>
  );
}
