/**
 * Every account destination, grouped as in the app's Profile screen
 * (app/frontend/src/screens/ProfileWithLogin/constants.ts). Used by the
 * profile page, the account side nav and the header account menu, so the
 * three never drift apart. Rows the web cannot do (language, switch account,
 * payment method, which the app also hides) are left out.
 */
import type { IconName } from "@/components/ui/Icon";
import type { Tint } from "@/components/checkout/kit";
import { CONTACT } from "@/components/content/contact";

export type ProfileAction = "contact" | "share" | "feedback" | "logout";

export interface ProfileItem {
  id: string;
  title: string;
  icon: IconName;
  tint: Tint;
  href?: string;
  external?: boolean;
  action?: ProfileAction;
  danger?: boolean;
  /** Shown in the header account menu. */
  menu?: boolean;
  /** Shown in the desktop side nav. */
  nav?: boolean;
}

export interface ProfileSection {
  id: string;
  title: string;
  items: ProfileItem[];
}

export const PROFILE_SECTIONS: ProfileSection[] = [
  {
    id: "your_account",
    title: "Your account",
    items: [
      { id: "my_orders", title: "Orders", icon: "box", tint: "brand", href: "/account/orders", menu: true, nav: true },
      { id: "my_returns", title: "Returns", icon: "return", tint: "warn", href: "/account/returns", menu: true, nav: true },
      { id: "my_refunds", title: "Refunds", icon: "wallet", tint: "ok", href: "/account/refunds", menu: true, nav: true },
      { id: "print_orders", title: "Print orders", icon: "printer", tint: "print", href: "/print/orders", menu: true, nav: true },
      { id: "my_book_requests", title: "Book requests", icon: "book", tint: "request", href: "/book-request", menu: true, nav: true },
      { id: "my_reviews", title: "My reviews", icon: "star", tint: "used", href: "/account/reviews", menu: true, nav: true },
      { id: "wishlist", title: "Wishlist", icon: "heart", tint: "bad", href: "/account/wishlist", menu: true, nav: true },
      { id: "saved_addresses", title: "Saved addresses", icon: "pin", tint: "print", href: "/account/addresses", menu: true, nav: true },
      { id: "search_history", title: "Search", icon: "search", tint: "slate", href: "/search" },
    ],
  },
  {
    id: "rewards",
    title: "Rewards and offers",
    items: [
      { id: "wallet", title: "Kitabwalah wallet", icon: "wallet", tint: "brand", href: "/account/wallet", menu: true, nav: true },
      { id: "coupons", title: "Coupons", icon: "tag", tint: "ok", href: "/account/coupons", menu: true, nav: true },
      { id: "refer_earn", title: "Refer and earn", icon: "share", tint: "sameday", href: "/account/referrals", menu: true, nav: true },
      { id: "gift_cards", title: "Gift cards", icon: "gift", tint: "request", href: "/gift-cards", menu: true, nav: true },
      { id: "gift_card_history", title: "Gift card history", icon: "doc", tint: "slate", href: "/account/gift-cards", nav: true },
    ],
  },
  {
    id: "preferences",
    title: "Preferences",
    items: [{ id: "notifications", title: "Notifications", icon: "bell", tint: "sameday", href: "/account/notifications", menu: true, nav: true }],
  },
  {
    id: "help_support",
    title: "Help and support",
    items: [
      { id: "contact_us", title: "Contact us", icon: "phone", tint: "ok", action: "contact" },
      { id: "support_chats", title: "Support chats", icon: "chat", tint: "print", href: "/support", menu: true },
      { id: "faq", title: "FAQs", icon: "info", tint: "slate", href: "/faq" },
      { id: "report_issue", title: "Report an issue", icon: "info", tint: "warn", href: "/support?view=report" },
    ],
  },
  {
    id: "business",
    title: "Kitabwalah for business",
    items: [
      { id: "reseller_hub", title: "Sell used books", icon: "recycle", tint: "used", href: "/sell" },
      { id: "become_seller", title: "Become a seller", icon: "store", tint: "brand", href: CONTACT.vendorPortal, external: true },
      { id: "enterprise", title: "Kitabwalah Enterprise", icon: "grid", tint: "print", href: "/business/enterprise" },
      { id: "advertise", title: "Advertise your brand", icon: "mail", tint: "sameday", href: "/business/advertise" },
      { id: "gst_details", title: "GST details", icon: "doc", tint: "slate", href: "/account/billing", nav: true },
    ],
  },
  {
    id: "giving_back",
    title: "Giving back",
    items: [
      { id: "donate_books", title: "Donate books", icon: "heart", tint: "ok", href: "/used-books/sell?tab=donate" },
      { id: "certificates", title: "Verify a donation certificate", icon: "certificate", tint: "used", href: "/certificate-verification" },
    ],
  },
  {
    id: "about",
    title: "About Kitabwalah",
    items: [
      { id: "about_us", title: "About us", icon: "book", tint: "brand", href: "/pages/about-us" },
      { id: "share_app", title: "Share Kitabwalah", icon: "share", tint: "ok", action: "share" },
      { id: "feedback", title: "Your feedback", icon: "chat", tint: "sameday", action: "feedback" },
    ],
  },
  {
    id: "legal",
    title: "Legal",
    items: [
      { id: "privacy", title: "Privacy policy", icon: "shield", tint: "slate", href: "/privacy" },
      { id: "terms", title: "Terms and conditions", icon: "doc", tint: "slate", href: "/terms" },
      { id: "refund_policy", title: "Refund policy", icon: "return", tint: "slate", href: "/pages/refund-policy" },
      { id: "shipping_policy", title: "Shipping policy", icon: "truck", tint: "slate", href: "/pages/shipping-policy" },
    ],
  },
  {
    id: "account_actions",
    title: "Account",
    items: [
      { id: "logout", title: "Log out", icon: "logout", tint: "slate", action: "logout" },
      { id: "delete_account", title: "Delete account", icon: "trash", tint: "bad", href: "/account/delete", danger: true },
    ],
  },
];

const all = PROFILE_SECTIONS.flatMap((s) => s.items);

/** Header account menu, in the order the owner asked for. */
export const MENU_ITEMS: ProfileItem[] = [
  "my_orders",
  "my_returns",
  "my_refunds",
  "print_orders",
  "my_book_requests",
  "wishlist",
  "coupons",
  "gift_cards",
  "refer_earn",
  "saved_addresses",
  "notifications",
  "my_reviews",
  "support_chats",
].map((id) => all.find((i) => i.id === id)!);

/** Desktop side nav groups. */
export const NAV_GROUPS: ProfileItem[][] = PROFILE_SECTIONS.map((s) => s.items.filter((i) => i.nav)).filter((g) => g.length);
