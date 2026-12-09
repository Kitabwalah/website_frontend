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
    <nav aria-label="Services" className="grid grid-cols-2 gap-2 md:grid-cols-4">
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} className="flex items-center gap-3 rounded-lg border border-line bg-surface px-3 py-3 transition-colors hover:border-line-strong">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-yellow-ground text-ink"><Icon name={l.icon} size={22} /></span>
          <span className="min-w-0">
            <span className="block text-[14px] font-bold leading-tight text-ink">{l.label}</span>
            <span className="mt-0.5 hidden truncate text-[12px] text-ink-3 sm:block">{l.sub}</span>
          </span>
        </Link>
      ))}
    </nav>
  );
}
