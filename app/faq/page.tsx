import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui/primitives";
import { ButtonLink } from "@/components/ui/Button";
import { JsonLd } from "@/components/seo/JsonLd";
import { FAQ_ITEMS } from "@/components/content/faq";
import { FaqList } from "@/components/content/FaqList";
import { Prose } from "@/components/content/Prose";
import { getAdminPage } from "@/components/content/pages";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Frequently asked questions",
  description: "Answers about delivery, same-day delivery, order tracking, cancellations, returns, refunds, used-book grades, printing, payments and gift cards at Kitabwalah.",
  alternates: { canonical: "/faq" },
};

export default async function FaqPage() {
  const admin = await getAdminPage("faq");
  const ld = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ_ITEMS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  return (
    <Container className="max-w-[880px] py-6">
      {!admin ? <JsonLd data={ld} /> : null}
      <h1 className="text-2xl font-extrabold text-ink sm:text-[28px]">Frequently asked questions</h1>
      <div className="mt-5">{admin ? <div className="rounded-sm bg-surface p-5 sm:p-8"><Prose html={admin.content} /></div> : <FaqList items={FAQ_ITEMS} openFirst />}</div>
      <div className="mt-6 flex flex-col items-start gap-3 rounded-sm border border-line bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-[16px] font-bold text-ink">Still need help?</h2>
          <p className="text-sm text-ink-3">
            Chat with our team from <Link href="/support" className="underline underline-offset-2">Help and support</Link>, or see the <Link href="/pages/refund-policy" className="underline underline-offset-2">refund policy</Link>.
          </p>
        </div>
        <ButtonLink href="/contact">Contact us</ButtonLink>
      </div>
    </Container>
  );
}
