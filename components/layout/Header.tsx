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
    <header className="sticky top-0 z-50 bg-header text-surface">
      <Container className="flex h-16 items-center gap-3 sm:gap-5">
        <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="Kitabwalah home">
          {/* Placeholder until the owner's wordmark file (white "kitab" + yellow "walah") is added to /public/brand. */}
          <Image src="/brand/kicon.png" alt="" width={36} height={36} className="rounded-sm" priority />
          <span className="font-display hidden text-[21px] font-bold leading-none sm:inline">
            <span className="text-surface">kitab</span>
            <span className="text-brand">walah</span>
          </span>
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
      <nav aria-label="Categories" className="border-b border-line bg-surface text-ink">
        <Container className="no-scrollbar flex h-11 items-center gap-1 overflow-x-auto font-display text-[13px] font-medium text-ink-2">
          <NavLink href="/shop">All books</NavLink>
          {categories.slice(0, 12).map((c) => (
            <NavLink key={c.id} href={categoryHref(c.slug)}>
              {decodeEntities(c.name)}
            </NavLink>
          ))}
          <span className="mx-1 h-4 w-px shrink-0 bg-line" aria-hidden />
          <NavLink href="/print">Print</NavLink>
          <NavLink href="/used-books">Used books</NavLink>
          <NavLink href="/same-day">Same day</NavLink>
        </Container>
      </nav>
    </header>
  );
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="shrink-0 whitespace-nowrap rounded-sm px-2.5 py-1.5 hover:bg-surface-2 hover:text-ink">
      {children}
    </Link>
  );
}
