import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/Icon";
import { JsonLd } from "@/components/seo/JsonLd";
import { Prose } from "@/components/content/Prose";
import { getPost } from "@/components/content/blog";
import { SITE_URL } from "@/lib/config";
import { decodeEntities, formatDate, plainText } from "@/lib/format";
import { r20, r28 } from "@/components/services/shape";

export const revalidate = 600;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await getPost(slug);
  if (!p) return { title: "Article not found", robots: { index: false } };
  const title = decodeEntities(p.metaTitle ?? p.title);
  return {
    title,
    description: p.metaDescription ?? (plainText(p.excerpt ?? p.html, 155) || undefined),
    alternates: { canonical: `/blog/${p.slug}` },
    openGraph: { type: "article", title, images: p.image ? [p.image] : undefined, publishedTime: p.publishedAt ?? undefined },
  };
}

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await getPost(slug);
  if (!p) notFound();
  const title = decodeEntities(p.title);
  return (
    <Container className="max-w-[880px] py-6 md:py-10">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: title,
          ...(p.image ? { image: [p.image] } : {}),
          ...(p.publishedAt ? { datePublished: p.publishedAt } : {}),
          ...(p.updatedAt ? { dateModified: p.updatedAt } : {}),
          ...(p.author ? { author: { "@type": "Person", name: p.author } } : {}),
          publisher: { "@type": "Organization", name: "Kitabwalah", url: SITE_URL },
          mainEntityOfPage: `${SITE_URL}/blog/${p.slug}`,
        }}
      />
      <Link href="/blog" className="mb-4 inline-flex items-center gap-1 text-[15px] font-semibold text-link hover:underline">
        <Icon name="chevronLeft" size={16} /> Blog
      </Link>
      <article className={`${r28} bg-surface px-5 py-7 sm:px-12 sm:py-12`}>
        <h1 className="max-w-[24ch] text-[34px] font-bold leading-[40px] tracking-[-0.012em] text-ink md:text-[44px] md:leading-[50px]">{title}</h1>
        <p className="mt-3 text-[15px] text-ink-3">{[p.author, formatDate(p.publishedAt)].filter(Boolean).join(", ")}</p>
        {p.image ? (
          <div className={`relative mt-7 aspect-[16/9] overflow-hidden bg-surface-2 ${r20}`}>
            <Image src={p.image} alt="" fill priority sizes="(max-width: 900px) 100vw, 820px" className="object-cover" unoptimized={!/kitabwalah\.com|amazonaws\.com/.test(p.image)} />
          </div>
        ) : null}
        <Prose html={p.html} className="mx-auto mt-8" />
      </article>
    </Container>
  );
}
