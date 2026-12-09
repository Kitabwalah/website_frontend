import type { Metadata } from "next";
import { Suspense } from "react";
import { Container } from "@/components/ui/primitives";
import { ListSkeleton, ServiceHero } from "@/components/services/ui";
import { BookRequests } from "@/components/services/bookrequest/BookRequests";
import { RequestArt } from "@/components/services/art";

export const metadata: Metadata = {
  title: "Request a book we do not have",
  description: "Cannot find a book on Kitabwalah? Tell us the title, author or ISBN and our team will look for it and reply with a price.",
  alternates: { canonical: "/book-request" },
};

export default function BookRequestPage() {
  return (
    <>
      <ServiceHero tone="request" compact title="Request a book" intro="Cannot find it in the shop? Send us the details and we will try to get it for you." art={<RequestArt />} />
      <Container className="py-6 md:py-8">
      <Suspense fallback={<ListSkeleton />}>
        <BookRequests />
      </Suspense>
      </Container>
    </>
  );
}
