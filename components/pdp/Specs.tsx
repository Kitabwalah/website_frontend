import Link from "next/link";
import type { ProductDetail } from "@/lib/types";
import { decodeEntities } from "@/lib/format";

const FORMAT: Record<string, string> = { physical: "Printed book", ebook: "eBook", digital: "Digital" };

/** Product details as a grouped inset list (§10.12, §13.3): only rows the catalogue has. */
export function Specs({ p }: { p: ProductDetail }) {
  const dims = p.dimensions as { length?: number; width?: number; height?: number; unit?: string } | null;
  const rows: [string, React.ReactNode][] = [];
  const add = (k: string, v: React.ReactNode) => {
    if (v !== null && v !== undefined && v !== "") rows.push([k, v]);
  };
  const lk = "text-link hover:underline";
  add("Author", p.author ? <Link className={lk} href={`/search?q=${encodeURIComponent(p.author)}`}>{p.author}</Link> : null);
  add("Publisher", p.publisher ? <Link className={lk} href={`/search?q=${encodeURIComponent(p.publisher)}`}>{p.publisher}</Link> : null);
  add("ISBN", p.isbn);
  add("Edition", p.edition);
  add("Language", p.language);
  add("Binding", p.binding);
  add("Pages", p.pages ? String(p.pages) : null);
  add("Genre", p.genre);
  add("Format", p.bookFormat && p.bookFormat !== "physical" ? FORMAT[p.bookFormat] ?? p.bookFormat : null);
  add("Condition", p.condition === "used_condition" ? `Used${p.conditionDescription ? `: ${p.conditionDescription}` : ""}` : null);
  add("Weight", p.weight ? `${Number(p.weight)} g` : null);
  add("Dimensions", dims && dims.length ? `${dims.length} x ${dims.width ?? "?"} x ${dims.height ?? "?"} ${dims.unit ?? "cm"}` : null);
  add("SKU", p.sku);
  add("Category", p.categories.length ? p.categories.map((c, i) => (
    <span key={c.id}>
      {i > 0 ? ", " : ""}
      <Link className={lk} href={`/product-category/${c.slug}`}>{decodeEntities(c.name)}</Link>
    </span>
  )) : null);
  if (!rows.length) return null;
  return (
    /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
    <section className="rounded-lg bg-surface pt-4 sm:pt-6" aria-labelledby="specs">
      <h2 id="specs" className="px-4 text-[21px] font-semibold leading-[26px] text-ink sm:px-6">Product details</h2>
      <dl className="mt-2 pb-2">
        {rows.map(([k, v]) => (
          <div key={k} className="relative grid grid-cols-[40%_1fr] gap-3 px-4 py-3 sm:px-6 [&:not(:last-child)]:after:absolute [&:not(:last-child)]:after:bottom-0 [&:not(:last-child)]:after:left-4 [&:not(:last-child)]:after:right-0 [&:not(:last-child)]:after:h-px [&:not(:last-child)]:after:bg-line-soft sm:[&:not(:last-child)]:after:left-6">
            <dt className="text-[13px] leading-[22px] text-ink-3">{k}</dt>
            <dd className="min-w-0 break-words text-[15px] text-ink">{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
