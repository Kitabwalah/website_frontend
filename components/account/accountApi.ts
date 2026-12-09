/** Account endpoints, same contract as the app's src/api modules
 *  (profileApi, walletApi, giftCardApi, returnsApi, refundsApi, wishlistApi,
 *  referralsApi, notificationsApi, myReviewsApi, uploadService). */
import { api } from "@/lib/api";
import type { GatewayIntent } from "@/lib/payments";
import type { ImageVersions } from "@/lib/types";

export interface UserProfile {
  id: number;
  phone: string | null;
  email: string | null;
  displayName: string;
  firstName: string | null;
  lastName: string | null;
  profilePicture: string | null;
  role: string;
  referralCode: string | null;
  walletBalance: string;
  phoneVerified: boolean;
  emailVerified: boolean;
  createdAt: string;
  contactPhone?: string | null;
}

export const profileApi = {
  get: () => api<UserProfile>("/users/profile"),
  update: (body: { firstName?: string; lastName?: string; displayName?: string }) => api<UserProfile>("/users/profile", { method: "PUT", body }),
  changePhoneRequest: (phone: string) => api("/auth/change-phone/request", { method: "POST", body: { phone } }),
  changePhoneConfirm: (phone: string, otp: string) => api("/auth/change-phone/confirm", { method: "POST", body: { phone, otp } }),
  changeEmailRequest: (email: string) => api("/auth/change-email/request", { method: "POST", body: { email } }),
  changeEmailConfirm: (email: string, otp: string) => api("/auth/change-email/confirm", { method: "POST", body: { email, otp } }),
  billing: () => api<{ gstin: string | null; businessName: string | null }>("/users/billing-profile"),
  updateBilling: (body: { gstin?: string; businessName?: string }) => api<{ gstin: string | null; businessName: string | null }>("/users/billing-profile", { method: "PUT", body }),
  prefs: () => api<NotificationPreferences>("/users/notification-preferences"),
  updatePrefs: (body: Partial<NotificationPreferences>) => api<NotificationPreferences>("/users/notification-preferences", { method: "PUT", body }),
  deleteAccount: () => api("/users/account", { method: "DELETE" }),
};

export interface NotificationPreferences {
  orderUpdates: boolean;
  promotions: boolean;
  pushEnabled: boolean;
  whatsappEnabled: boolean;
  smsEnabled: boolean;
  emailEnabled: boolean;
}

/* --------------------------------- Wallet --------------------------------- */

export interface WalletTxn {
  id: string | number;
  type: "credit" | "debit";
  source?: string;
  amount: string;
  balanceAfter?: string;
  orderId?: number | string | null;
  description?: string;
  createdAt: string;
}

export interface WalletView {
  balance: string;
  transactions: WalletTxn[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export const walletApi = {
  get: async (q: { page?: number; limit?: number; type?: "credit" | "debit" }) => {
    const d = await api<Partial<WalletView> & { pagination?: { total: number; totalPages?: number } }>("/users/wallet", { query: q });
    return {
      balance: String(d.balance ?? "0"),
      transactions: d.transactions ?? [],
      page: d.page ?? q.page ?? 1,
      limit: d.limit ?? q.limit ?? 20,
      total: d.total ?? d.pagination?.total ?? 0,
      totalPages: d.totalPages ?? d.pagination?.totalPages ?? 1,
    } as WalletView;
  },
  topup: async (amount: number) => {
    const d = await api<{ topupId: string; amount: string; payment?: GatewayIntent } & Partial<GatewayIntent>>("/users/wallet/topup", { method: "POST", body: { amount, gateway: "razorpay" } });
    return { topupId: String(d.topupId), intent: d.payment && typeof d.payment === "object" ? d.payment : (d as GatewayIntent) };
  },
  verify: (r: { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }) =>
    api<{ credited: boolean; alreadyCredited: boolean; walletBalance: string; amount: string }>("/users/wallet/topup/verify", { method: "POST", body: r }),
  status: (id: string) => api<{ status: string; credited: boolean; walletBalance: string }>(`/users/wallet/topup/${encodeURIComponent(id)}`),
};

export const TXN_LABEL: Record<string, string> = {
  order_payment: "Payment for order",
  order_refund: "Order refund",
  referral_reward: "Referral reward",
  top_up: "Added to wallet",
  admin_credit: "Credit from Kitabwalah",
  admin_debit: "Adjustment by Kitabwalah",
  gift_card: "Gift card added",
  gift_card_redemption: "Gift card added",
};

/* ------------------------------- Gift cards ------------------------------- */

export interface GiftCardView {
  id: number;
  code: string;
  claimCode: string;
  amount: string;
  balance: string;
  status: "active" | "redeemed" | "expired" | "disabled";
  recipientName: string | null;
  message: string | null;
  issuedAt: string;
  expiresAt: string;
  redeemedAt: string | null;
}

export const giftCardApi = {
  list: async () => {
    const d = await api<{ purchased?: GiftCardView[]; redeemed?: GiftCardView[] }>("/gift-cards");
    return { purchased: d.purchased ?? [], redeemed: d.redeemed ?? [] };
  },
  buy: async (body: { amount: number; recipientName?: string; recipientPhone?: string; recipientEmail?: string; message?: string }, key: string) => {
    const d = await api<{ purchaseId: string; amount: string; payment: GatewayIntent }>("/gift-cards", { method: "POST", body: { ...body, gateway: "razorpay" }, headers: { "Idempotency-Key": key } });
    return d;
  },
  verify: (r: { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }) =>
    api<{ issued: boolean; alreadyIssued: boolean; giftCard: (GiftCardView & { fullCode?: string; fullClaimCode?: string }) | null }>("/gift-cards/verify", { method: "POST", body: r }),
  purchase: (id: string) => api<{ status: string; issued: boolean; giftCard: GiftCardView | null }>(`/gift-cards/purchase/${encodeURIComponent(id)}`),
  redeem: (code: string, idempotencyKey: string) =>
    api<{ redeemed: boolean; alreadyRedeemed: boolean; amount: string; walletBalance: string; remainingBalance: string }>("/gift-cards/redeem", {
      method: "POST",
      body: { code: code.replace(/[^0-9a-zA-Z]/g, "").toUpperCase(), idempotencyKey },
    }),
};

/* --------------------------------- Returns --------------------------------- */

export type ReturnReason = "wrong_item" | "damaged_in_transit" | "not_as_described" | "missing_pages" | "other";
export const RETURN_REASONS: { value: ReturnReason; label: string }[] = [
  { value: "wrong_item", label: "Wrong item" },
  { value: "damaged_in_transit", label: "Damaged in transit" },
  { value: "not_as_described", label: "Not as described" },
  { value: "missing_pages", label: "Missing pages" },
  { value: "other", label: "Other" },
];

export interface ReturnView {
  source?: string;
  id: number;
  orderId: number;
  orderNumber: string;
  orderItemId: number;
  productName: string;
  quantity: number;
  reason: ReturnReason;
  reasonDescription: string | null;
  proofImages: string[];
  status: "pending" | "approved" | "pickup_scheduled" | "picked_up" | "refund_initiated" | "completed" | "rejected";
  refundAmount: string | null;
  refundMethod: "wallet" | "original_payment" | null;
  adminNote: string | null;
  createdAt: string;
}

export const RETURN_STATUS: Record<ReturnView["status"], string> = {
  pending: "Under review",
  approved: "Approved",
  pickup_scheduled: "Pickup scheduled",
  picked_up: "Picked up",
  refund_initiated: "Refund initiated",
  completed: "Refunded",
  rejected: "Rejected",
};

export const returnsApi = {
  list: async (q: { page?: number; limit?: number; status?: string }) => {
    const d = await api<{ items?: ReturnView[]; total?: number; totalPages?: number; page?: number } | ReturnView[]>("/returns", { query: q });
    if (Array.isArray(d)) return { items: d, total: d.length, totalPages: 1, page: 1 };
    return { items: d.items ?? [], total: d.total ?? 0, totalPages: d.totalPages ?? 1, page: d.page ?? 1 };
  },
  create: (body: { orderItemId: number; reason: ReturnReason; refundMethod: "wallet" | "original_payment"; reasonDescription?: string; proofImages?: string[]; quantity?: number; source?: string }) =>
    api<ReturnView>("/returns", { method: "POST", body }),
  cancel: (id: number, source?: string) => api<ReturnView>(`/returns/${id}/cancel`, { method: "PATCH", query: source === "usedbooks" ? { source } : undefined }),
};

/** POST /uploads/images?purpose=return (multipart field `file`). Returns the image URL. */
export async function uploadImage(file: File, purpose: "return" | "review" = "return"): Promise<string> {
  const fd = new FormData();
  fd.append("file", file);
  const d = await api<{ url: string }>("/uploads/images", { method: "POST", body: fd, query: { purpose } });
  return d.url;
}

/* --------------------------------- Refunds --------------------------------- */

export interface RefundView {
  id: number;
  orderSource?: string;
  orderId: number | null;
  orderNumber: string | null;
  returnId: number | null;
  source: "order_cancel" | "return" | "paid_after_cancel" | "print_cancel";
  amount: string;
  method: "wallet" | "razorpay_source" | "bank_transfer" | null;
  status: "awaiting_choice" | "pending" | "processing" | "succeeded" | "failed" | "manual_review";
  awaitingChoice: boolean;
  choiceDeadlineAt: string | null;
  settledAt: string | null;
  createdAt: string;
  message: string;
}

export const REFUND_STATUS: Record<RefundView["status"], string> = {
  awaiting_choice: "Action needed",
  pending: "Processing",
  processing: "On its way",
  succeeded: "Refunded",
  failed: "Retrying",
  manual_review: "Under review",
};
export const REFUND_SOURCE: Record<RefundView["source"], string> = {
  order_cancel: "Cancelled order",
  return: "Returned item",
  paid_after_cancel: "Payment after cancellation",
  print_cancel: "Cancelled print order",
};
export const REFUND_METHOD: Record<NonNullable<RefundView["method"]>, string> = {
  wallet: "Kitabwalah wallet",
  razorpay_source: "Original payment method",
  bank_transfer: "Bank transfer",
};

export const refundsApi = {
  list: async () => {
    const d = await api<RefundView[]>("/refunds");
    return Array.isArray(d) ? d : [];
  },
  options: (id: number, source?: string) =>
    api<{ refund: RefundView; options: { method: string; label: string; description: string; instant: boolean }[]; defaultsTo: string; defaultsAt: string | null }>(`/refunds/${id}/options`, {
      query: source === "usedbooks" ? { source } : undefined,
    }),
  choose: (id: number, method: "wallet" | "razorpay_source", source?: string) =>
    api<RefundView>(`/refunds/${id}/choice`, { method: "POST", body: { method }, query: source === "usedbooks" ? { source } : undefined }),
};

/* -------------------------------- Wishlist -------------------------------- */

export interface WishlistItem {
  id: number;
  productId: number;
  title: string;
  slug: string;
  regularPrice: string;
  salePrice: string | null;
  effectivePrice: string;
  cityPrice: string | null;
  inStock: boolean;
  isPurchasable: boolean;
  storeName: string;
  imageVersions: ImageVersions | null;
  addedAt: string;
}

export const wishlistApi = {
  list: async (page = 1) => {
    const d = await api<{ items?: WishlistItem[]; total?: number; totalPages?: number; page?: number } | WishlistItem[]>("/users/wishlist", { query: { page, limit: 40 } });
    if (Array.isArray(d)) return { items: d, total: d.length, totalPages: 1 };
    return { items: d.items ?? [], total: d.total ?? 0, totalPages: d.totalPages ?? 1 };
  },
  remove: (productId: number) => api(`/users/wishlist/${productId}`, { method: "DELETE" }),
};

/* --------------------------------- Reviews --------------------------------- */

export interface MyReview {
  id: number;
  productId: number;
  product: { id: number; title: string; slug: string; imageUrl?: string | null; primaryImage?: ImageVersions | null };
  rating: number;
  title: string | null;
  content: string | null;
  images: string[];
  status: string;
  isPublished: boolean;
  isVerifiedPurchase: boolean;
  vendorReply: string | null;
  createdAt: string;
}

export const reviewsApi = {
  list: async (page = 1) => {
    const d = await api<{ items?: MyReview[]; total?: number; totalPages?: number }>("/reviews", { query: { page, limit: 20 } });
    return { items: d.items ?? [], total: d.total ?? 0, totalPages: d.totalPages ?? 1 };
  },
  update: (id: number, body: { rating?: number; title?: string; content?: string }) => api<MyReview>(`/reviews/${id}`, { method: "PUT", body }),
  remove: (id: number) => api(`/reviews/${id}`, { method: "DELETE" }),
};

/* -------------------------------- Referrals -------------------------------- */

export interface ReferralSummary {
  referralCode: string;
  shareMessage: string;
  rewardPerReferral: string;
  totalReferrals: number;
  rewardedReferrals: number;
  totalEarned: string;
  referrals: { name: string; joinedAt: string; rewarded: boolean; rewardEarned: string | null }[];
}

export const referralsApi = {
  summary: () => api<ReferralSummary>("/users/referrals"),
};

/* ------------------------------ Notifications ------------------------------ */

export interface AppNotification {
  id: number;
  type: string;
  title: string;
  body: string;
  data: { orderId?: number; link?: string; [k: string]: unknown } | null;
  isRead: boolean;
  createdAt: string;
}

export const notificationsApi = {
  list: async (page = 1) => {
    const d = await api<{ items?: AppNotification[]; total?: number; totalPages?: number; unreadCount?: number }>("/notifications", { query: { audience: "customer", page, limit: 20 } });
    return { items: d.items ?? [], total: d.total ?? 0, totalPages: d.totalPages ?? 1, unreadCount: d.unreadCount ?? 0 };
  },
  markRead: (id: number) => api(`/notifications/${id}/read`, { method: "PATCH" }),
  markAllRead: () => api("/notifications/read-all", { method: "PATCH", query: { audience: "customer" } }),
};
