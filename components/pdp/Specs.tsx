import Link from "next/link";
import type { ProductDetail } from "@/lib/types";
import { decodeEntities } from "@/lib/format";

const FORMAT: Record<string, string> = { physical: "Printed book", ebook: "eBook", digital: "Digital" };

/** Spec table: only rows the catalogue actually has. */
export function Specs({ p }: { p: ProductDetail }) {
  const dims = p.dimensions as { length?: number; width?: number; height?: number; unit?: string } | null;
  const rows: [string, React.ReactNode][] = [];
  const add = (k: string, v: React.ReactNode) => {
    if (v !== null && v !== undefined && v !== "") rows.push([k, v]);
  };
  add("Author", p.author ? <Link className="underline-offset-2 hover:underline" href={`/search?q=${encodeURIComponent(p.author)}`}>{p.author}</Link> : null);
  add("Publisher", p.publisher ? <Link className="underline-offset-2 hover:underline" href={`/search?q=${encodeURIComponent(p.publisher)}`}>{p.publisher}</Link> : null);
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
      <Link className="underline-offset-2 hover:underline" href={`/product-category/${c.slug}`}>{decodeEntities(c.name)}</Link>
    </span>
  )) : null);
  if (!rows.length) return null;
  return (
    <table className="w-full text-[14px]">
      <tbody>
        {rows.map(([k, v]) => (
          <tr key={k} className="border-b border-line last:border-0">
            <th scope="row" className="w-[38%] bg-surface-2 px-3 py-2 text-left align-top font-semibold text-ink-3 sm:w-[30%]">{k}</th>
            <td className="px-3 py-2 text-ink">{v}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
