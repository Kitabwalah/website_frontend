import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { breadcrumbLd, type Crumb } from "@/lib/seo";
import { JsonLd } from "./JsonLd";

/** Visible trail + BreadcrumbList JSON-LD. The last crumb is the current page. */
export function Breadcrumbs({ crumbs, className }: { crumbs: Crumb[]; className?: string }) {
  const all = [{ name: "Home", href: "/" }, ...crumbs];
  return (
    <>
      <nav aria-label="Breadcrumb" className={className}>
        <ol className="flex flex-wrap items-center gap-1 text-[12px] text-ink-3">
          {all.map((c, i) => (
            <li key={c.href + i} className="flex min-w-0 items-center gap-1">
              {i > 0 ? <Icon name="chevronRight" size={12} className="shrink-0 text-ink-4" /> : null}
              {i === all.length - 1 ? (
                <span aria-current="page" className="line-clamp-1 text-ink-2">{c.name}</span>
              ) : (
                <Link href={c.href} className="whitespace-nowrap hover:text-ink hover:underline">
                  {c.name}
                </Link>
              )}
            </li>
          ))}
        </ol>
      </nav>
      <JsonLd data={breadcrumbLd(all)} />
    </>
  );
}
