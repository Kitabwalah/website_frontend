import type { Metadata } from "next";
import { Suspense } from "react";
import { Container } from "@/components/ui/primitives";
import { ListSkeleton, ServiceHero } from "@/components/services/ui";
import { SupportCentre } from "@/components/services/support/SupportCentre";
import { SupportArt } from "@/components/services/art";

export const metadata: Metadata = {
  title: "Help and support",
  description: "Get help with an order, report a problem, chat with the Kitabwalah team or find quick answers.",
  alternates: { canonical: "/support" },
};

export default function SupportPage() {
  return (
    <>
      <ServiceHero tone="brand" compact title="Help and support" intro="Track an order, report a problem or chat with the Kitabwalah team." art={<SupportArt />} />
      <Container className="py-6 md:py-8">
      <Suspense fallback={<ListSkeleton />}>
        <SupportCentre />
      </Suspense>
      </Container>
    </>
  );
}
