import type { Metadata } from "next";
import { TrackOrder } from "@/components/account/TrackOrder";

export const metadata: Metadata = {
  title: "Track your order",
  description: "Track your Kitabwalah order: delivery status, courier tracking and the delivery code.",
  alternates: { canonical: "/track-order" },
};

export default function Page() {
  return <TrackOrder />;
}
