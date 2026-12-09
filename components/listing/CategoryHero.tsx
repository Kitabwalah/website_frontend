import Image from "next/image";
import Link from "next/link";
import type { Banner, Category } from "@/lib/types";
import { decodeEntities } from "@/lib/format";

/**
 * Top of a category page, poster first: the admin's category poster large on
 * the left, the category name and its subcategories (with their pictures) on
 * the right. Without a poster it falls back to the category picture.
 */
export function CategoryHero({ cat, poster, total, base }: { cat: Category; poster: Banner | null; total: number; base: string }) {
  const name = decodeEntities(cat.name);
  const children = cat.children ?? [];
  const img = poster?.imageUrl ?? cat.imageUrl;
  return (
    <section className="mb-4 grid gap-3 lg:grid-cols-12" aria-label={name}>
      {img ? (
        <div className="relative overflow-hidden rounded-sm bg-surface-2 lg:col-span-7" style={{ backgroundColor: poster?.colors?.sides || undefined }}>
          <span className="relative block aspect-[2/1]">
            <Image src={img} alt={poster?.title || name} fill priority sizes="(max-width: 1024px) 100vw, 760px" className={poster ? "object-cover" : "object-contain p-6"} />
          </span>
        </div>
      ) : null}
      <div className={`flex flex-col rounded-sm bg-header p-5 text-surface ${img ? "lg:col-span-5" : "lg:col-span-12"}`}>
        <h1 className="text-[26px] font-bold leading-tight sm:text-[32px]">{name}</h1>
        <p className="mt-1 text-[14px] text-surface/70">{total ? `${total.toLocaleString("en-IN")} products` : "Products coming soon"}</p>
        {children.length ? (
          <ul className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:mt-auto lg:grid-cols-3">
            {children.slice(0, 9).map((c) => (
              <li key={c.id}>
                <Link prefetch={false} href={`${base}/${c.slug}`} className="group block rounded-sm bg-surface/8 p-1.5 transition-colors hover:bg-surface/15">
                  <span className="relative block aspect-square overflow-hidden rounded-sm bg-surface-2">
                    {c.imageUrl ? <Image src={c.imageUrl} alt="" fill sizes="110px" className="object-cover transition-transform duration-300 ease-[var(--ease-out)] group-hover:scale-[1.03]" /> : null}
                  </span>
                  <span className="mt-1.5 block truncate text-center text-[12px] font-semibold">{decodeEntities(c.name)}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}
