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
    <header className="sticky top-0 z-50 bg-brand">
      <Container className="flex h-16 items-center gap-3 sm:gap-5">
        <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="Kitabwalah home">
          <Image src="/brand/kicon.png" alt="" width={36} height={36} className="rounded-md" priority />
          <span className="hidden text-[19px] font-extrabold tracking-tight text-ink sm:inline">Kitabwalah</span>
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
      <nav aria-label="Categories" className="border-t border-ink/10 bg-surface">
        <Container className="no-scrollbar flex h-11 items-center gap-1 overflow-x-auto text-[13px] font-semibold text-ink-2">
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
