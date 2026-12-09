import Link from "next/link";
import { cn } from "@/lib/format";
import { Icon } from "@/components/ui/Icon";
import { hrefWith, type SP } from "./query";

function pagesToShow(cur: number, total: number): (number | "gap")[] {
  const set = new Set([1, total, cur - 1, cur, cur + 1, cur - 2, cur + 2].filter((n) => n >= 1 && n <= total));
  const sorted = [...set].sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  sorted.forEach((n, i) => {
    if (i > 0 && n - sorted[i - 1] > 1) out.push("gap");
    out.push(n);
  });
  return out;
}

/** Numbered pagination with rel prev/next (links + head hints). */
export function Pagination({ base, sp, page, totalPages }: { base: string; sp: SP; page: number; totalPages: number }) {
  if (totalPages <= 1) return null;
  const href = (n: number) => hrefWith(base, sp, { page: n === 1 ? null : String(n) });
  const item = "grid h-10 min-w-10 place-items-center circle px-3 text-[15px] font-semibold tabular-nums transition-[background-color,transform] duration-150 active:scale-95";
  return (
    <nav aria-label="Pagination" className="mt-10 flex flex-wrap items-center justify-center gap-1.5">
      {page > 1 ? <link rel="prev" href={href(page - 1)} /> : null}
      {page < totalPages ? <link rel="next" href={href(page + 1)} /> : null}
      {page > 1 ? (
        <Link href={href(page - 1)} rel="prev" className={cn(item, "bg-surface text-ink hover:bg-surface-3")}>
          <span className="flex items-center gap-1"><Icon name="chevronLeft" size={14} />Previous</span>
        </Link>
      ) : null}
      {pagesToShow(page, totalPages).map((n, i) =>
        n === "gap" ? (
          <span key={`g${i}`} className="px-1 text-ink-3">…</span>
        ) : (
          <Link key={n} href={href(n)} aria-current={n === page ? "page" : undefined} className={cn(item, n === page ? "bg-ink text-surface" : "bg-surface text-ink-2 hover:bg-surface-3")}>
            {n}
          </Link>
        ),
      )}
      {page < totalPages ? (
        <Link href={href(page + 1)} rel="next" className={cn(item, "bg-surface text-ink hover:bg-surface-3")}>
          <span className="flex items-center gap-1">Next<Icon name="chevronRight" size={14} /></span>
        </Link>
      ) : null}
    </nav>
  );
}
