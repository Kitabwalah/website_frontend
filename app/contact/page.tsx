import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/Icon";
import { CONTACT } from "@/components/content/contact";
import { ContactForm } from "@/components/content/ContactForm";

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
    <Container className="py-6">
      <h1 className="text-2xl font-extrabold text-ink sm:text-[28px]">Contact us</h1>
      <p className="mt-1.5 max-w-2xl text-[15px] text-ink-3">For an order you placed, the fastest way is a chat from <Link href="/support" className="underline underline-offset-2">Help and support</Link>, where the order details are already attached.</p>
      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        <section className="rounded-sm border border-line bg-surface p-5 sm:p-6 lg:col-span-7">
          <h2 className="mb-4 text-[16px] font-bold text-ink">Send us a message</h2>
          <ContactForm />
        </section>
        <aside className="space-y-4 lg:col-span-5">
          <ul className="divide-y divide-line rounded-sm border border-line bg-surface">
            {rows.map((r) => (
              <li key={r.label}>
                <a href={r.href} target={r.href.startsWith("http") ? "_blank" : undefined} rel={r.href.startsWith("http") ? "noopener" : undefined} className="flex items-center gap-3 px-4 py-3.5 hover:bg-surface-2">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-sm bg-yellow-ground text-ink"><Icon name={r.icon} size={20} /></span>
                  <span className="min-w-0">
                    <span className="block text-[12px] text-ink-3">{r.label}</span>
                    <span className="block truncate text-[15px] font-semibold text-ink">{r.value}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
          <div className="rounded-sm border border-line bg-surface p-4 text-[14px] text-ink-2">
            <p className="flex items-center gap-2 font-semibold text-ink"><Icon name="clock" size={18} /> Support hours</p>
            <p className="mt-1">{CONTACT.hours}</p>
          </div>
          <div className="rounded-sm border border-line bg-surface p-4 text-[14px]">
            <p className="font-semibold text-ink">Quick links</p>
            <ul className="mt-2 space-y-1.5 text-ink-2">
              <li><Link href="/track-order" className="hover:underline">Track an order</Link></li>
              <li><Link href="/support?view=report" className="hover:underline">Report a problem with an order</Link></li>
              <li><Link href="/faq" className="hover:underline">FAQs</Link></li>
              <li><Link href="/enterprise" className="hover:underline">Bulk and school orders</Link></li>
            </ul>
          </div>
        </aside>
      </div>
    </Container>
  );
}
