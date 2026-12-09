import type { Metadata } from "next";
import { Container } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/Icon";
import { LeadForm } from "@/components/services/leads/LeadForm";
import { ServiceHero } from "@/components/services/ui";
import { r20 } from "@/components/services/shape";

export const metadata: Metadata = {
  title: "Advertise your brand with Kitabwalah",
  description: "Reach students with package inserts, app banners, branded bookmarks and campus drives through Kitabwalah. Send an advertising inquiry.",
  alternates: { canonical: "/advertise" },
};

export default function AdvertisePage() {
  return (
    <>
      <ServiceHero tone="brand" compact title="Advertise with Kitabwalah" intro="Reach students across campuses with book sleeve ads, app banners and package inserts." />
      <Container className="py-6 md:py-10">
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <ul className={`${r20} divide-y divide-line-soft bg-surface px-5 text-[15px] leading-[22px] text-ink-2`}>
            <li className="py-4"><span className="font-bold text-ink">Package inserts and bookmarks.</span> Your flyer or bookmark travels inside our book parcels.</li>
            <li className="py-4"><span className="font-bold text-ink">In-app banners and notifications.</span> Placements in the Kitabwalah app and website.</li>
            <li className="py-4"><span className="font-bold text-ink">Campus drives.</span> Sponsor events and drives with our team.</li>
          </ul>
          <div className={`${r20} mt-4 space-y-3 bg-surface p-5 text-[15px]`}>
            <a href="mailto:ads@kitabwalah.com" className="flex items-center gap-3 font-semibold text-ink hover:text-link"><Icon name="mail" size={18} className="text-ink-3" /> ads@kitabwalah.com</a>
            <a href="tel:+919431831461" className="flex items-center gap-3 font-semibold text-ink hover:text-link"><Icon name="phone" size={18} className="text-ink-3" /> +91 94318 31461</a>
          </div>
        </div>
        <section className={`${r20} bg-surface p-5 sm:p-7 lg:col-span-7`}>
          <h2 className="mb-5 text-[22px] font-bold leading-7 text-ink">Tell us about your campaign</h2>
          <LeadForm
            type="advertise"
            orgLabel="Brand or company name"
            choices={[
              { name: "format", label: "Preferred format", options: ["Package inserts", "In-app banner", "Branded bookmarks", "Push notification", "Campus drive sponsorship"] },
              { name: "budget", label: "Estimated monthly budget", options: ["Under ₹25,000", "₹25,000 to ₹50,000", "₹50,000 to ₹10,00,000", "Above ₹10,00,000"] },
            ]}
            notesLabel="Campaign goals and audience"
          />
        </section>
      </div>
    </Container>
    </>
  );
}
