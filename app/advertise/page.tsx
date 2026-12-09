import type { Metadata } from "next";
import { Container } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/Icon";
import { LeadForm } from "@/components/services/leads/LeadForm";

export const metadata: Metadata = {
  title: "Advertise your brand with Kitabwalah",
  description: "Reach students with package inserts, app banners, branded bookmarks and campus drives through Kitabwalah. Send an advertising inquiry.",
  alternates: { canonical: "/advertise" },
};

export default function AdvertisePage() {
  return (
    <Container className="py-6">
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h1 className="text-2xl font-extrabold leading-tight text-ink sm:text-[30px]">Advertise with Kitabwalah</h1>
          <p className="mt-2 text-[15px] text-ink-3">Reach students across campuses with book sleeve ads, app banners and package inserts.</p>
          <ul className="mt-5 divide-y divide-line border-y border-line text-[14px] text-ink-2">
            <li className="py-3"><span className="font-bold text-ink">Package inserts and bookmarks.</span> Your flyer or bookmark travels inside our book parcels.</li>
            <li className="py-3"><span className="font-bold text-ink">In-app banners and notifications.</span> Placements in the Kitabwalah app and website.</li>
            <li className="py-3"><span className="font-bold text-ink">Campus drives.</span> Sponsor events and drives with our team.</li>
          </ul>
          <div className="mt-5 space-y-2 text-[14px]">
            <a href="mailto:ads@kitabwalah.com" className="flex items-center gap-2 text-ink hover:underline"><Icon name="mail" size={18} className="text-ink-3" /> ads@kitabwalah.com</a>
            <a href="tel:+919431831461" className="flex items-center gap-2 text-ink hover:underline"><Icon name="phone" size={18} className="text-ink-3" /> +91 94318 31461</a>
          </div>
        </div>
        <section className="rounded-sm border border-line bg-surface p-5 sm:p-6 lg:col-span-7">
          <h2 className="mb-4 text-[17px] font-bold text-ink">Tell us about your campaign</h2>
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
  );
}
