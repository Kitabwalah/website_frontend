import { asset } from "@/lib/assets";
import Link from "next/link";
import Image from "next/image";
import type { Category } from "@/lib/types";
import { decodeEntities } from "@/lib/format";
import { Container } from "@/components/ui/primitives";
import { HeaderActions, HeaderShell, LocationButton } from "./HeaderClient";
import { SearchBox } from "./SearchBox";

export function categoryHref(slug: string) {
  return `/product-category/${slug}`;
}

/**
 * Header, brief v3 §10.1: a white material bar. Desktop: wordmark, location
 * capsule, search, account and cart (64px), with the category strip (44px)
 * that slides away on scroll down and returns on scroll up. Phones: the top
 * row scrolls away and the search stays pinned, as in the app.
 */
export function Header({ categories }: { categories: Category[] }) {
  return (
    <HeaderShell
      strip={
        <nav aria-label="Categories" className="fade-x">
          <Container className="no-scrollbar flex h-11 items-center gap-1 overflow-x-auto text-[14px] font-medium text-ink-2">
            <NavLink href="/shop">All books</NavLink>
            {categories.slice(0, 12).map((c) => (
              <NavLink key={c.id} href={categoryHref(c.slug)}>
                {decodeEntities(c.name)}
              </NavLink>
            ))}
            <span className="mx-1.5 h-4 w-px shrink-0 bg-line" aria-hidden />
            <NavLink href="/print" tone="print">Print</NavLink>
            <NavLink href="/used-books" tone="used">Used books</NavLink>
            <NavLink href="/same-day" tone="sameday">Same day</NavLink>
            <NavLink href="/business" tone="business">For business</NavLink>
          </Container>
        </nav>
      }
    >
      <Container className="flex h-14 items-center gap-2.5 sm:gap-4 md:h-16">
        <Link href="/" className="press flex shrink-0 items-center" aria-label="Kitabwalah home">
          <Image src={asset("/brand/kitabwalah-logo-light-bg.svg")} alt="Kitabwalah" width={150} height={41} className="h-[30px] w-auto md:h-[36px]" priority unoptimized />
        </Link>
        <LocationButton />
        <div className="hidden min-w-0 max-w-[640px] flex-1 md:block">
          <SearchBox />
        </div>
        <HeaderActions />
      </Container>
      <div className="px-4 pb-2 md:hidden" data-header-search>
        <SearchBox />
      </div>
    </HeaderShell>
  );
}

const TONES = {
  print: "text-print-deep hover:bg-print-tint",
  used: "text-used-deep hover:bg-used-tint",
  sameday: "text-sameday-deep hover:bg-sameday-tint",
  business: "bg-brand-tint text-ink hover:bg-brand-tint-2",
} as const;

/** Category strip item. Services carry their own hue on hover (brief v3 §5.4). */
function NavLink({ href, children, tone }: { href: string; children: React.ReactNode; tone?: keyof typeof TONES }) {
  return (
    // slop-ok[rounded]: brief v3 §6.1 capsule hover state on the strip
    <Link href={href} className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 transition-colors ${tone ? `${TONES[tone]} font-semibold` : "hover:bg-surface-3 hover:text-ink"}`}>
      {children}
    </Link>
  );
}
