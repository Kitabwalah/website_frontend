import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Container } from "@/components/ui/primitives";
import { Prose } from "@/components/content/Prose";
import { PAGE_ALIASES, PAGE_SLUGS, resolvePage } from "@/components/content/pages";
import { formatDate } from "@/lib/format";

export const revalidate = 3600;

export function generateStaticParams() {
  return Object.keys(PAGE_SLUGS).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  if (PAGE_ALIASES[slug]) return {};
  const p = await resolvePage(slug);
  if (!p) return { title: "Page not found", robots: { index: false } };
  return { title: p.title, description: p.description || undefined, alternates: { canonical: p.canonical } };
}

const RELATED: [string, string][] = [
  ["/pages/about-us", "About us"],
  ["/pages/shipping-policy", "Shipping and returns"],
  ["/pages/refund-policy", "Cancellation and refunds"],
  ["/pages/terms-and-conditions", "Terms and conditions"],
  ["/pages/privacy-policy", "Privacy policy"],
  ["/faq", "FAQs"],
  ["/contact", "Contact us"],
];

export default async function StaticPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const alias = PAGE_ALIASES[slug];
  if (alias) permanentRedirect(alias);
  const p = await resolvePage(slug);
  if (!p) notFound();
  return (
    <Container className="py-6">
      <div className="grid gap-6 lg:grid-cols-12">
        <article className="rounded-lg bg-surface p-5 sm:p-8 lg:col-span-9">
          <h1 className="text-2xl font-extrabold text-ink sm:text-[28px]">{p.title}</h1>
          {p.updatedAt ? <p className="mt-1 text-[13px] text-ink-3">Updated {formatDate(p.updatedAt)}</p> : null}
          <Prose html={p.html} className="mt-4" />
        </article>
        <nav className="lg:col-span-3" aria-label="Help pages">
          <ul className="rounded-lg border border-line bg-surface py-1 text-[14px]">
            {RELATED.map(([href, label]) => (
              <li key={href}>
                <Link href={href} aria-current={href === `/pages/${slug}` ? "page" : undefined} className="block px-4 py-2 text-ink-2 hover:bg-surface-2 aria-[current=page]:font-bold aria-[current=page]:text-ink">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </Container>
  );
}
