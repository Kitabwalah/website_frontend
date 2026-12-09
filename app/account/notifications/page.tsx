import type { Metadata } from "next";
import { NotificationsPage } from "@/components/profile/Rewards";

export const metadata: Metadata = { title: "Notifications" };

export default function Page() {
  return <NotificationsPage />;
}
