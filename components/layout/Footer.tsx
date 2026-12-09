import Link from "next/link";
import Image from "next/image";
import type { Category } from "@/lib/types";
import { decodeEntities } from "@/lib/format";
import { Container } from "@/components/ui/primitives";
import { PLAY_STORE_URL } from "@/lib/config";
import { categoryHref } from "./Header";
import { NewsletterForm } from "./NewsletterForm";

const help: [string, string][] = [
  ["/track-order", "Track your order"],
  ["/support", "Help and support"],
  ["/pages/shipping-policy", "Shipping and delivery"],
  ["/pages/refund-policy", "Cancellation and refunds"],
  ["/faq", "FAQs"],
  ["/contact", "Contact us"],
];
const company: [string, string][] = [
  ["/pages/about-us", "About Kitabwalah"],
  ["/blog", "Blog"],
  ["/sell", "Sell on Kitabwalah"],
  ["/stores", "Stores"],
  ["/enterprise", "Bulk and school orders"],
  ["/certificate-verification", "Certificate verification"],
];
const services: [string, string][] = [
  ["/print", "Printing"],
  ["/used-books", "Buy used books"],
  ["/used-books/sell", "Sell or donate books"],
  ["/book-request", "Request a book"],
  ["/gift-cards", "Gift cards"],
  ["/same-day", "Same-day delivery"],
];

export function Footer({ categories }: { categories: Category[] }) {
  return (
    <footer className="mt-12 bg-ink text-[13px] text-surface/75">
      <Container className="grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Link href="/" className="flex items-center gap-2 text-surface">
            <Image src="/brand/kicon.png" alt="" width={34} height={34} className="rounded-sm" />
            <span className="font-display text-[20px] font-bold leading-none"><span className="text-surface">kitab</span><span className="text-brand">walah</span></span>
          </Link>
          <p className="mt-3 max-w-xs leading-relaxed">New and used books, stationery and printing, delivered from shops in Bihar.</p>
          <div className="mt-5">
            <NewsletterForm />
          </div>
          <a href={PLAY_STORE_URL} target="_blank" rel="noopener" className="mt-5 inline-flex items-center gap-2 rounded-sm border border-surface/25 px-3 py-2 font-semibold text-surface hover:border-surface/60">
            Get the Android app
          </a>
        </div>
        <FooterCol title="Shop" links={categories.slice(0, 7).map((c) => [categoryHref(c.slug), decodeEntities(c.name)])} className="lg:col-span-2" />
        <FooterCol title="Services" links={services} className="lg:col-span-2" />
        <FooterCol title="Help" links={help} className="lg:col-span-2" />
        <FooterCol title="Company" links={company} className="lg:col-span-2" />
      </Container>
      <div className="border-t border-surface/10">
        <Container className="flex flex-col gap-2 py-4 text-[12px] sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Kitabwalah. All rights reserved.</p>
          <nav className="flex flex-wrap gap-x-4 gap-y-1">
            <Link href="/pages/privacy-policy" className="hover:text-surface">Privacy policy</Link>
            <Link href="/pages/terms-and-conditions" className="hover:text-surface">Terms and conditions</Link>
            <Link href="/pages/refund-policy" className="hover:text-surface">Refund policy</Link>
          </nav>
        </Container>
      </div>
    </footer>
  );
}

function FooterCol({ title, links, className }: { title: string; links: [string, string][]; className?: string }) {
  return (
    <div className={className}>
      <h3 className="mb-3 text-[14px] font-bold text-surface">{title}</h3>
      <ul className="space-y-2">
        {links.map(([href, label]) => (
          <li key={href}>
            <Link href={href} className="hover:text-surface hover:underline">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
