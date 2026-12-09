import Link from "next/link";
import { Icon, type IconName } from "@/components/ui/Icon";

const LINKS: { href: string; label: string; sub: string; icon: IconName }[] = [
  { href: "/print", label: "Print store", sub: "Upload a PDF, get prints delivered", icon: "printer" },
  { href: "/used-books", label: "Used books", sub: "Buy, sell or donate", icon: "recycle" },
  { href: "/same-day", label: "Same-day delivery", sub: "Where your pincode allows", icon: "bolt" },
  { href: "/book-request", label: "Request a book", sub: "Tell us what you cannot find", icon: "book" },
];

/** Links to the app's own services, the way the app home shows them. */
export function Shortcuts() {
  return (
    // One ruled strip divided by hairlines, not a row of icon cards.
    <nav aria-label="Services" className="grid grid-cols-2 divide-line border-y border-line bg-surface md:grid-cols-4 md:divide-x [&>a:nth-child(-n+2)]:border-b [&>a:nth-child(-n+2)]:border-line md:[&>a:nth-child(-n+2)]:border-b-0 [&>a:nth-child(odd)]:border-r [&>a:nth-child(odd)]:border-line md:[&>a]:border-r-0">
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} className="group flex items-start gap-2.5 px-4 py-3.5">
          <Icon name={l.icon} size={20} className="mt-0.5 shrink-0 text-ink-3" />
          <span className="min-w-0">
            <span className="font-display block text-[14px] font-semibold leading-tight text-ink underline-offset-4 group-hover:underline">{l.label}</span>
            <span className="mt-0.5 hidden truncate text-[13px] text-ink-3 sm:block">{l.sub}</span>
          </span>
        </Link>
      ))}
    </nav>
  );
}
