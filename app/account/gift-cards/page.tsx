import type { Metadata } from "next";
import { GiftCards } from "@/components/account/Money";

export const metadata: Metadata = { title: "Gift cards" };

export default function Page() {
  return <GiftCards />;
}
