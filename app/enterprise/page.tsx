import type { Metadata } from "next";
import { Container } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/Icon";
import { FaqList } from "@/components/content/FaqList";
import { LeadForm } from "@/components/services/leads/LeadForm";
import { ServiceHero } from "@/components/services/ui";
import { r20 } from "@/components/services/shape";

export const metadata: Metadata = {
  title: "Bulk book orders for schools, coaching centres and libraries",
  description: "Kitabwalah Enterprise: bulk orders for schools, coaching centres and libraries, with GST invoices, volume pricing and scheduled delivery. Send an inquiry.",
  alternates: { canonical: "/enterprise" },
};

const FAQS = [
  { q: "How do bulk orders work for schools and coaching institutes?", a: "We provide customised catalogue quotes, syllabus-aligned book bundling, volume pricing and scheduled bulk delivery to your campus or branch addresses." },
  { q: "Can we get GST invoices for institution tax claims?", a: "Yes. Enterprise orders include B2B GST invoices with your organisation's GSTIN so you can claim Input Tax Credit." },
  { q: "What is the minimum order quantity for enterprise pricing?", a: "Enterprise discounts start from 20 copies per title or combined bulk orders above ₹10,000. Contact our team for tier discounts." },
  { q: "Do you offer print-on-demand for study modules?", a: "Yes. Through the Kitabwalah print store we print, bind and pack study modules, test papers and notes for coaching centres and libraries." },
];

export default function EnterprisePage() {
  return (
    <>
      <ServiceHero tone="brand" compact title="Kitabwalah for schools and institutions" intro="Bulk orders for schools, coaching centres and libraries, with GST invoices and scheduled delivery." />
      <Container className="py-6 md:py-10">
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <ul className={`${r20} divide-y divide-line-soft bg-surface px-5 text-[15px] leading-[22px] text-ink-2`}>
            <li className="py-4"><span className="font-bold text-ink">Quotes for your book list.</span> Send the titles or the syllabus and we price the whole set.</li>
            <li className="py-4"><span className="font-bold text-ink">GST invoices.</span> B2B invoices with your GSTIN on every enterprise order.</li>
            <li className="py-4"><span className="font-bold text-ink">Delivery on your schedule.</span> To the campus or to each branch.</li>
          </ul>
          <div className={`${r20} mt-4 space-y-3 bg-surface p-5 text-[15px]`}>
            <a href="mailto:enterprise@kitabwalah.com" className="flex items-center gap-3 font-semibold text-ink hover:text-link"><Icon name="mail" size={18} className="text-ink-3" /> enterprise@kitabwalah.com</a>
            <a href="tel:+919431831461" className="flex items-center gap-3 font-semibold text-ink hover:text-link"><Icon name="phone" size={18} className="text-ink-3" /> +91 94318 31461</a>
          </div>
        </div>
        <section className={`${r20} bg-surface p-5 sm:p-7 lg:col-span-7`}>
          <h2 className="mb-5 text-[22px] font-bold leading-7 text-ink">Send a bulk order inquiry</h2>
          <LeadForm
            type="enterprise"
            orgLabel="Institution or business name"
            choices={[{ name: "orgType", label: "Organisation type", options: ["School", "Coaching centre", "Library", "Corporate", "Retailer or distributor"] }]}
            notesLabel="Requirements"
            notesPlaceholder="Titles, classes, quantities and when you need them"
          />
        </section>
      </div>
      <section className="mt-12 max-w-[880px]">
        <h2 className="mb-4 text-[28px] font-bold leading-[34px] tracking-[-0.008em] text-ink">Questions from institutions</h2>
        <FaqList items={FAQS} />
      </section>
    </Container>
    </>
  );
}
