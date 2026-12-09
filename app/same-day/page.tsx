import type { Metadata } from "next";
import { Container } from "@/components/ui/primitives";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { SameDay } from "@/components/listing/SameDay";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Same-day delivery",
  description: "Books and stationery that Kitabwalah can deliver today at your pincode. Enter your pincode to see what reaches you the same day.",
  path: "/same-day",
});

export default function SameDayPage() {
  return (
    <Container className="py-4">
      <Breadcrumbs crumbs={[{ name: "Same-day delivery", href: "/same-day" }]} className="mb-3" />
      <h1 className="mb-3 text-[22px] font-extrabold text-ink">Same-day delivery</h1>
      <SameDay />
    </Container>
  );
}
