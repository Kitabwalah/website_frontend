import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/Icon";
import { CONTACT } from "@/components/content/contact";
import { ContactForm } from "@/components/content/ContactForm";
import { ServiceHero } from "@/components/services/ui";
import { r20 } from "@/components/services/shape";

export const metadata: Metadata = {
  title: "Contact us",
  description: `Contact Kitabwalah by phone, WhatsApp or email (${CONTACT.supportEmail}), or send us a message. Support hours ${CONTACT.hours}.`,
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  const rows = [
    { icon: "phone" as const, label: "Call us", value: CONTACT.phoneDisplay, href: `tel:${CONTACT.phone}` },
    { icon: "whatsapp" as const, label: "WhatsApp", value: CONTACT.phoneDisplay, href: `https://wa.me/${CONTACT.whatsapp}` },
    { icon: "mail" as const, label: "Customer support", value: CONTACT.supportEmail, href: `mailto:${CONTACT.supportEmail}` },
    { icon: "mail" as const, label: "Business and partnerships", value: CONTACT.businessEmail, href: `mailto:${CONTACT.businessEmail}` },
  ];
  return (
    <>
      <ServiceHero tone="brand" compact title="Contact us" intro={<>For an order you placed, the fastest way is a chat from <Link href="/support" className="font-semibold text-link hover:underline">Help and support</Link>, where the order details are already attached.</>} />
      <Container className="py-6 md:py-10">
      <div className="grid gap-5 lg:grid-cols-12">
        <section className={`${r20} bg-surface p-5 sm:p-7 lg:col-span-7`}>
          <h2 className="mb-5 text-[22px] font-bold leading-7 text-ink">Send us a message</h2>
          <ContactForm />
        </section>
        <aside className="space-y-4 lg:col-span-5">
          <ul className={`${r20} overflow-hidden bg-surface`}>
            {rows.map((r) => (
              <li key={r.label}>
                <a href={r.href} target={r.href.startsWith("http") ? "_blank" : undefined} rel={r.href.startsWith("http") ? "noopener" : undefined} className="flex items-center gap-3.5 border-b border-line-soft px-4 py-3.5 transition-colors last:border-0 hover:bg-surface-2 active:bg-surface-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-sm bg-brand-tint text-ink"><Icon name={r.icon} size={20} /></span>
                  <span className="min-w-0">
                    <span className="block text-[13px] text-ink-3">{r.label}</span>
                    <span className="block truncate text-[16px] font-semibold text-ink">{r.value}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
          <div className={`${r20} bg-surface p-5 text-[15px] text-ink-2`}>
            <p className="flex items-center gap-2 font-semibold text-ink"><Icon name="clock" size={18} /> Support hours</p>
            <p className="mt-1">{CONTACT.hours}</p>
          </div>
          <div className={`${r20} bg-surface p-5 text-[15px]`}>
            <p className="font-semibold text-ink">Quick links</p>
            <ul className="mt-2 space-y-2 font-medium text-link">
              <li><Link href="/track-order" className="hover:underline">Track an order</Link></li>
              <li><Link href="/support?view=report" className="hover:underline">Report a problem with an order</Link></li>
              <li><Link href="/faq" className="hover:underline">FAQs</Link></li>
              <li><Link href="/business/enterprise" className="hover:underline">Bulk and school orders</Link></li>
            </ul>
          </div>
        </aside>
      </div>
    </Container>
    </>
  );
}
