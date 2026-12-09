import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui/primitives";
import { ButtonLink } from "@/components/ui/Button";
import { JsonLd } from "@/components/seo/JsonLd";
import { FAQ_ITEMS } from "@/components/content/faq";
import { FaqList } from "@/components/content/FaqList";
import { Prose } from "@/components/content/Prose";
import { getAdminPage } from "@/components/content/pages";
import { ServiceHero } from "@/components/services/ui";
import { r20 } from "@/components/services/shape";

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
    <>
      {!admin ? <JsonLd data={ld} /> : null}
      <ServiceHero tone="brand" compact overlap title="Frequently asked questions" intro="Delivery, orders, returns, used-book grades, printing and payments." />
    <Container className="relative -mt-20 pb-12">
    <div className="mx-auto max-w-[880px]">
      <div>{admin ? <div className={`${r20} bg-surface p-5 sm:p-8`}><Prose html={admin.content} /></div> : <FaqList items={FAQ_ITEMS} openFirst />}</div>
      <div className={`${r20} mt-6 flex flex-col items-start gap-4 bg-surface p-6 sm:flex-row sm:items-center sm:justify-between`}>
        <div>
          <h2 className="text-[20px] font-semibold text-ink">Still need help?</h2>
          <p className="mt-1 text-[15px] text-ink-2">
            Chat with our team from <Link href="/support" className="underline underline-offset-2">Help and support</Link>, or see the <Link href="/pages/refund-policy" className="underline underline-offset-2">refund policy</Link>.
          </p>
        </div>
        <ButtonLink href="/contact">Contact us</ButtonLink>
      </div>
    </div>
      </Container>
    </>
  );
}
