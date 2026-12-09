import type { Metadata } from "next";
import { MyGiftCards } from "@/components/profile/GiftCards";

export const metadata: Metadata = { title: "Gift cards" };

export default function Page() {
  return <MyGiftCards />;
}
