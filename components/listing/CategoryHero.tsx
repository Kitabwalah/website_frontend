import Image from "next/image";
import Link from "next/link";
import type { Banner, Category } from "@/lib/types";
import { cn, decodeEntities } from "@/lib/format";
import { kitStyles as s } from "@/components/checkout/kit";

/** Category plate tints (DESIGN_DIRECTION §5.5), picked by id so they stay put. */
const TINTS = ["#fff3c7", "#e7f8f0", "#eaf1ff", "#feeceb", "#fff1e0", "#e3f3f1", "#f6efe6", "#f1f5f9"];
export const tintFor = (id: number) => TINTS[Math.abs(id) % TINTS.length];

/**
 * Top of a category page (§13.2): large title with the product count, then the
 * admin's 2:1 poster (r-2xl) next to a tinted panel of sub-category plates.
 * The plates fan in once per visit (the page's authored moment, §11.4).
 * Without a poster, the panel spans the full width.
 */
export function CategoryHero({ cat, poster, total, base }: { cat: Category; poster: Banner | null; total: number; base: string }) {
  const name = decodeEntities(cat.name);
  const children = cat.children ?? [];
  const img = poster?.imageUrl ?? cat.imageUrl;
  const tint = tintFor(cat.id);
  return (
    <section className="mb-8" aria-label={name}>
      <div className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h1 className="text-[30px] font-bold leading-[36px] tracking-[-0.012em] text-ink sm:text-[34px] sm:leading-[40px] lg:text-[44px] lg:leading-[50px]">{name}</h1>
        <span className="text-[15px] font-medium text-ink-3">{total ? `${total.toLocaleString("en-IN")} products` : "Products coming soon"}</span>
      </div>

      <div className={cn("grid gap-4 lg:grid-cols-12", !img && !children.length && "hidden")}>
        {img ? (
          <div
            // slop-ok[rounded]: brief v3 §6.1 iOS radius scale
            className={cn("lift relative overflow-hidden rounded-xl bg-surface-2 sm:rounded-2xl", children.length ? "lg:col-span-7" : "lg:col-span-12")}
            style={{ backgroundColor: poster?.colors?.sides || tint }}
          >
            <span className="relative block aspect-[2/1]">
              <Image src={img} alt={poster?.title || name} fill priority sizes="(max-width: 1024px) 100vw, 760px" className={poster ? "object-contain" : "object-contain p-8"} />
            </span>
          </div>
        ) : null}

        {children.length ? (
          /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
          <div className={cn("hidden flex-col rounded-2xl p-5 sm:flex lg:p-6", img ? "lg:col-span-5" : "lg:col-span-12")} style={{ backgroundColor: tint }}>
            <h2 className="text-[17px] font-semibold leading-[22px] text-ink">Shop by type</h2>
            <ul className={cn("mt-4 grid flex-1 gap-3", children.length <= 3 ? "content-center" : "content-start", img ? "grid-cols-4 lg:grid-cols-3" : "grid-cols-4 lg:grid-cols-8")}>
              {children.slice(0, img ? 6 : 16).map((c, i) => (
                <li key={c.id} className={s.fan} style={{ "--i": i } as React.CSSProperties}>
                  {/* slop-ok[rounded,shadow]: brief v3 §6.1 iOS radius scale; v3 §6.2 elevation (floating layer, control thumb, cta glow or plate hover) */}
                  <Link prefetch={false} href={`${base}/${c.slug}`} className="group block rounded-lg bg-surface p-2 transition-[transform,box-shadow] duration-300 ease-[var(--ease-apple)] hover:shadow-[var(--shadow-e1-hover)] active:scale-[.98] lg:hover:scale-[1.01]">
                    <span className="relative block aspect-square overflow-hidden rounded-sm" style={{ backgroundColor: tintFor(c.id) }}>
                      {c.imageUrl ? <Image src={c.imageUrl} alt="" fill sizes="120px" className="object-cover transition-transform duration-300 ease-[var(--ease-apple)] group-hover:scale-[1.03]" /> : null}
                    </span>
                    <span className="mt-2 line-clamp-2 block min-h-[2.5em] text-center text-[13px] font-semibold leading-[1.25] text-ink">{decodeEntities(c.name)}</span>
                  </Link>
                </li>
              ))}
            </ul>
            {children.length > (img ? 6 : 16) ? <p className="mt-3 text-[13px] text-ink-2">More types are in the filters.</p> : null}
          </div>
        ) : null}
      </div>

      {/* Phones: sub-categories as a row of 76px plates (§13.2 mobile) */}
      {children.length ? (
        <ul className="no-scrollbar -mx-3 mt-4 flex gap-3 overflow-x-auto px-3 sm:hidden">
          {children.map((c, i) => (
            <li key={c.id} className={cn("w-[76px] shrink-0", s.fan)} style={{ "--i": Math.min(i, 6) } as React.CSSProperties}>
              <Link prefetch={false} href={`${base}/${c.slug}`} className="block active:scale-95">
                {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
                <span className="relative block h-[76px] w-[76px] overflow-hidden rounded-lg" style={{ backgroundColor: tintFor(c.id) }}>
                  {c.imageUrl ? <Image src={c.imageUrl} alt="" fill sizes="76px" className="object-cover" /> : null}
                </span>
                <span className="mt-1.5 line-clamp-2 block text-center text-[12px] font-medium leading-[1.25] text-ink">{decodeEntities(c.name)}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
