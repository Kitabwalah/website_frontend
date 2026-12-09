import type { Metadata } from "next";
import { Container } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/Icon";
import { FaqList } from "@/components/content/FaqList";
import { LeadForm } from "@/components/services/leads/LeadForm";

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
    <Container className="py-6">
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h1 className="text-2xl font-extrabold leading-tight text-ink sm:text-[30px]">Kitabwalah for schools and institutions</h1>
          <p className="mt-2 text-[15px] text-ink-3">Bulk orders for schools, coaching centres and libraries, with GST invoices and scheduled delivery.</p>
          <ul className="mt-5 divide-y divide-line border-y border-line text-[14px] text-ink-2">
            <li className="py-3"><span className="font-bold text-ink">Quotes for your book list.</span> Send the titles or the syllabus and we price the whole set.</li>
            <li className="py-3"><span className="font-bold text-ink">GST invoices.</span> B2B invoices with your GSTIN on every enterprise order.</li>
            <li className="py-3"><span className="font-bold text-ink">Delivery on your schedule.</span> To the campus or to each branch.</li>
          </ul>
          <div className="mt-5 space-y-2 text-[14px]">
            <a href="mailto:enterprise@kitabwalah.com" className="flex items-center gap-2 text-ink hover:underline"><Icon name="mail" size={18} className="text-ink-3" /> enterprise@kitabwalah.com</a>
            <a href="tel:+919431831461" className="flex items-center gap-2 text-ink hover:underline"><Icon name="phone" size={18} className="text-ink-3" /> +91 94318 31461</a>
          </div>
        </div>
        <section className="rounded-sm border border-line bg-surface p-5 sm:p-6 lg:col-span-7">
          <h2 className="mb-4 text-[17px] font-bold text-ink">Send a bulk order inquiry</h2>
          <LeadForm
            type="enterprise"
            orgLabel="Institution or business name"
            choices={[{ name: "orgType", label: "Organisation type", options: ["School", "Coaching centre", "Library", "Corporate", "Retailer or distributor"] }]}
            notesLabel="Requirements"
            notesPlaceholder="Titles, classes, quantities and when you need them"
          />
        </section>
      </div>
      <section className="mt-8 max-w-3xl">
        <h2 className="mb-3 text-lg font-extrabold text-ink">Questions from institutions</h2>
        <FaqList items={FAQS} />
      </section>
    </Container>
  );
}
