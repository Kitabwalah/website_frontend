import type { Metadata } from "next";
import { ReferralsPage } from "@/components/profile/Rewards";

export const metadata: Metadata = { title: "Refer and earn" };

export default function Page() {
  return <ReferralsPage />;
}
