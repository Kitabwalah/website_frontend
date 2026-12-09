import Link from "next/link";
import Image from "next/image";
import type { Category } from "@/lib/types";
import { decodeEntities } from "@/lib/format";
import { Container } from "@/components/ui/primitives";
import { HeaderActions, LocationButton } from "./HeaderClient";
import { SearchBox } from "./SearchBox";

export function categoryHref(slug: string) {
  return `/product-category/${slug}`;
}

/** Sticky two-row header: brand + delivery + search + account/cart, then the category strip. */
export function Header({ categories }: { categories: Category[] }) {
  return (
    <header className="material-bar sticky top-0 z-50 border-b border-ink/[0.06] text-ink">
      <Container className="flex h-16 items-center gap-3 sm:gap-5">
        <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="Kitabwalah home">
                    <Image src="/brand/kitabwalah-logo-light-bg.svg" alt="Kitabwalah" width={150} height={41} className="h-[32px] w-auto sm:h-[40px]" priority unoptimized />
        </Link>
        <LocationButton />
        <div className="hidden flex-1 md:block">
          <SearchBox />
        </div>
        <HeaderActions />
      </Container>
      <div className="px-3 pb-2.5 md:hidden">
        <SearchBox />
      </div>
      <nav aria-label="Categories" className="hidden md:block">
        <Container className="no-scrollbar flex h-12 items-center gap-1.5 overflow-x-auto text-[14px] font-medium text-ink-2">
          <NavLink href="/shop">All books</NavLink>
          {categories.slice(0, 12).map((c) => (
            <NavLink key={c.id} href={categoryHref(c.slug)}>
              {decodeEntities(c.name)}
            </NavLink>
          ))}
          <span className="mx-1 h-5 w-px shrink-0 bg-line" aria-hidden />
          <NavLink href="/print" tone="print">Print</NavLink>
          <NavLink href="/used-books" tone="used">Used books</NavLink>
          <NavLink href="/same-day" tone="sameday">Same day</NavLink>
        </Container>
      </nav>
    </header>
  );
}

const TONES = {
  print: "bg-print-tint text-print-deep",
  used: "bg-used-tint text-used-deep",
  sameday: "bg-sameday-tint text-sameday-deep",
} as const;

/** Category strip item: a capsule. Services carry their own hue (brief v3 §5.4). */
function NavLink({ href, children, tone }: { href: string; children: React.ReactNode; tone?: keyof typeof TONES }) {
  return (
    <Link href={href} className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 transition-colors ${tone ? `${TONES[tone]} font-semibold hover:brightness-95` : "hover:bg-surface-3 hover:text-ink"}`}>
      {children}
    </Link>
  );
}
