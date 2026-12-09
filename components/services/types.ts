/**
 * Contracts for the app-service pages (print, used books, book requests,
 * donations, support, leads, resellers). Mirrors the app's verified types in
 * app/frontend/src/{types,usedbooks}/ and the backend DTOs.
 */
import type { ImageVersions } from "@/lib/types";

/* ---------------- Print store ---------------- */
export type PrintColourMode = "bw" | "colour";
export type PrintPaperSize = "a4" | "a3" | "legal";
export type PrintSide = "single" | "double";
export type PrintBinding = "none" | "staple" | "spiral" | "soft_cover";
export type PrintOrderStatus = "pending" | "confirmed" | "printing" | "ready" | "completed" | "cancelled";

export const PRINT_PAPER_LABELS: Record<PrintPaperSize, string> = { a4: "A4", a3: "A3", legal: "Legal" };
export const PRINT_BINDING_LABELS: Record<PrintBinding, string> = { none: "No binding", staple: "Staple", spiral: "Spiral binding", soft_cover: "Soft cover" };
export const PRINT_STATUS_LABELS: Record<PrintOrderStatus, string> = {
  pending: "Awaiting payment",
  confirmed: "Confirmed",
  printing: "Printing",
  ready: "Ready",
  completed: "Completed",
  cancelled: "Cancelled",
};
export const PRINT_PDF = "application/pdf";
export const PRINT_DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
export const PRINT_MAX_BYTES = 50 * 1024 * 1024;

export interface PrintRate { colourMode: PrintColourMode; paperSize: PrintPaperSize; side: PrintSide; ratePaise: number; rate: string; isDefault: boolean }
export interface PrintBindingOption { binding: PrintBinding; chargePaise: number; charge: string; isDefault: boolean }
export interface PrintPricing {
  rates: PrintRate[];
  binding: PrintBindingOption[];
  gstPercent: number;
  minOrderPaise: number;
  minOrder: string;
  limits: { maxPages: number; maxCopies: number; maxItems: number };
  note: string;
}
export interface PrintDocument { id: number; originalFilename: string; contentType: string; sizeBytes: number; pageCount: number | null; status: string; uploadedAt: string }
export interface PrintItemInput {
  documentId: number;
  pages: number;
  copies: number;
  colourMode: PrintColourMode;
  paperSize: PrintPaperSize;
  side: PrintSide;
  binding?: PrintBinding;
  instructions?: string;
}
export interface PrintDelivery { promisedBy: string; label: string; sameDay: boolean }
export interface PrintQuote {
  subtotalPaise?: number;
  discountPaise?: number;
  discountLabel?: string | null;
  amountPaise: number;
  gstPaise: number;
  totalPaise: number;
  gstPercent: number;
  delivery?: PrintDelivery | null;
  /** Delivery fee inside totalPaise; only priced when the quote named a saved address. */
  deliveryPaise?: number;
  deliveryCharge?: { source: string; feePaise: number; fee: string; gstPaise: number; chargePaise: number; freeAbovePaise: number | null; waived: boolean } | null;
}
export interface PrintOrderItem {
  id: number;
  documentId: number;
  documentName: string;
  pages: number;
  copies: number;
  colourMode: string;
  paperSize: string;
  side: string;
  binding: PrintBinding;
  lineTotalPaise: number;
  instructions: string | null;
}
export interface PrintOrder {
  id: number;
  printOrderNumber: string;
  status: PrintOrderStatus;
  paymentStatus: string;
  paymentMethod: string;
  discountPaise?: number;
  amountPaise: number;
  gstPaise: number;
  totalPaise: number;
  pincode: string;
  customerNote: string | null;
  cancellationReason: string | null;
  items: PrintOrderItem[];
  createdAt: string;
  delivery?: PrintDelivery | null;
}
export interface GatewayIntent { gateway: "razorpay" | "cashfree"; gatewayOrderId: string; amountPaise: number; currency: string; keyId?: string }
export interface PrintOrderIntent { order: PrintOrder; paid: boolean; payment: GatewayIntent | null }

export interface Address {
  id: number;
  label: string;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

export interface Serviceability {
  pincode: string;
  deliverable: boolean;
  printEnabled?: boolean;
  sameDayEligible?: boolean;
  message?: string | null;
  district?: string | null;
  state?: string | null;
}

/* ---------------- Used books ---------------- */
export type BookCondition = "like_new" | "good" | "acceptable" | "poor";
export const CONDITION_LABELS: Record<BookCondition, string> = { like_new: "Like new", good: "Good", acceptable: "Acceptable", poor: "Poor" };
export const CONDITION_HINTS: Record<BookCondition, string> = {
  like_new: "Looks unused, no marks",
  good: "Light wear, all pages intact",
  acceptable: "Visible wear, marks or highlighting",
  poor: "Heavily used but readable",
};
export type UsedImage = ImageVersions | string;
export interface UsedBookCard {
  id: number;
  title: string;
  slug: string;
  author?: string | null;
  condition: BookCondition;
  regularPrice: string;
  salePrice?: string | null;
  effectivePrice: string;
  inStock: boolean;
  stockQuantity: number;
  imageUrl?: string | null;
  primaryImage?: UsedImage | null;
  seller?: { id: number; storeName?: string | null; storeSlug?: string | null; city?: string | null } | null;
  categories?: { id: number; name: string; slug: string }[];
  createdAt?: string;
}
export interface UsedBookDetail extends UsedBookCard {
  publisher?: string | null;
  isbn?: string | null;
  language?: string | null;
  description?: string | null;
  conditionNote?: string | null;
  images?: UsedImage[];
}
export interface UsedCategory { id: number; name: string; slug: string; parentId: number | null; bookCount: number }
export type UsedSort = "newest" | "price_asc" | "price_desc" | "relevance";
export interface UsedPage<T> { items: T[]; page: number; limit: number; total: number; totalPages: number; hasMore?: boolean }

export interface Listing {
  id: number;
  title: string;
  author?: string | null;
  condition: BookCondition;
  price?: string | number;
  regularPrice?: string | number;
  sellingPrice?: string | number | null;
  salePrice?: string | number | null;
  stock?: number;
  stockQuantity?: number;
  status: string;
  rejectionReason?: string | null;
  images?: UsedImage[];
  primaryImage?: UsedImage | null;
  imageUrl?: string | null;
  createdAt?: string | null;
}
export const LISTING_STATUS_LABELS: Record<string, string> = { pending_review: "In review", active: "Live", rejected: "Rejected", paused: "Paused", sold_out: "Sold out" };

/* ---------------- Donations ---------------- */
export type DonationStatus = "requested" | "approved" | "pickup_scheduled" | "picked_up" | "received" | "rejected" | "cancelled";
export const DONATION_STATUS_LABELS: Record<DonationStatus, string> = {
  requested: "Requested",
  approved: "Approved",
  pickup_scheduled: "Pickup scheduled",
  picked_up: "Picked up",
  received: "Received",
  rejected: "Not accepted",
  cancelled: "Cancelled",
};
export interface Donation {
  id: number;
  donationNumber: string;
  status: DonationStatus;
  booksClaimed: number;
  booksReceived: number | null;
  pickup: { name: string; phone: string; address: string; city: string | null; pincode: string; scheduledFor: string | null };
  note: string | null;
  adminNote: string | null;
  canCancel: boolean;
  createdAt: string;
}
export interface DonationList extends UsedPage<Donation> { totalBooksDonated: number }

/* ---------------- Book requests ---------------- */
export interface BookRequestMessage { id: number; sender: "user" | "admin" | "system"; body: string; createdAt: string }
export interface BookRequest {
  id: number;
  title: string;
  author: string | null;
  publisher: string | null;
  isbn: string | null;
  edition: string | null;
  language: string | null;
  quantity: number;
  conditionPref: "new" | "used" | "any" | null;
  budgetRupees: string | null;
  notes: string | null;
  status: string;
  statusLabel: string;
  createdAt: string;
  updatedAt: string;
  unreadAdminMessages: number;
  offer: { price: string; etaDays: number | null; note: string | null; expiresAt: string | null; expired: boolean; productId: number | null; productSlug: string | null } | null;
  product: { id: number; slug: string; title: string; image: string | null } | null;
  orderId: number | null;
  messages?: BookRequestMessage[];
}
export interface BookRequestList { items: BookRequest[]; page: number; limit: number; total: number; hasMore: boolean }

/* ---------------- Support ---------------- */
export type SupportStatus = "open" | "in_progress" | "resolved" | "closed";
export const SUPPORT_STATUS_LABELS: Record<SupportStatus, string> = { open: "Open", in_progress: "In progress", resolved: "Resolved", closed: "Closed" };
export interface TicketMessage { id: number; authorRole: "customer" | "vendor" | "admin"; authorName: string; isMine: boolean; body: string; createdAt: string }
export interface SupportTicket {
  id: number;
  subject: string;
  status: SupportStatus;
  order: { id: number; orderNumber: string } | null;
  store: { vendorId: number; storeName: string } | null;
  message: string;
  resolutionNote: string | null;
  messageCount: number;
  lastActivityAt: string;
  createdAt: string;
  messages?: TicketMessage[];
}
export type IssueCategory = "delivery" | "payment" | "product" | "account" | "other";
export const ISSUE_CATEGORIES: { value: IssueCategory; label: string }[] = [
  { value: "delivery", label: "Order or delivery" },
  { value: "payment", label: "Payment" },
  { value: "product", label: "Book condition" },
  { value: "account", label: "Account" },
  { value: "other", label: "Website problem or other" },
];
export interface IssueReport {
  id: number;
  category: IssueCategory;
  description: string;
  status: SupportStatus;
  resolutionNote: string | null;
  order: { id: number; orderNumber: string } | null;
  createdAt: string;
}
export interface Paged<T> { items: T[]; page: number; limit: number; total: number; totalPages: number }

/* ---------------- Orders (read-only summary for pickers and the assistant) ---------------- */
export interface OrderSummary {
  id: number;
  orderNumber: string;
  status: string;
  source?: "kitabwalah" | "usedbooks";
  createdAt: string;
  tracking?: { label: string; detail: string | null } | null;
  totals?: { total: string } | null;
  items?: { product?: { title?: string } | null; title?: string; quantity?: number }[];
}

/* ---------------- Resellers ---------------- */
export interface ResellerProfile { id: number; referralCode: string; totalReferrals: number; totalEarnings: string; isActive: boolean; createdAt: string }
export type KycStatus = "not_submitted" | "submitted" | "rejected" | "approved";
export interface ResellerKyc {
  status: KycStatus;
  rejectionReason: string | null;
  submittedAt: string | null;
  form: { fullName: string | null; address: string | null; city: string | null; state: string | null; pincode: string | null; idType: "pan" | "aadhaar" | null; idNumberMasked: string | null };
}
export interface SellerOrder {
  orderId: number;
  orderNumber: string;
  orderStatus: string;
  vendorStatus: string;
  payment?: { type: "cod" | "prepaid"; label: string };
  placedAt: string;
  shipTo?: { name?: string; city?: string; state?: string; pincode?: string } | null;
  vendorSubtotal: string;
  vendorEarning: string;
  settlementStatus: string;
  items: { id: number; title?: string; productTitle?: string; quantity: number; status?: string; lineTotal?: string; product?: { title?: string } | null }[];
}
export interface SellerEarnings { totals: { totalEarnings: string; totalWithdrawn: string; pendingBalance: string } }
export interface SellerBalance { availableToWithdraw: string; reserved: string; minimumRequest: string; payoutDetailsOnFile: boolean }
export interface SellerWithdrawal { id: number; amount: string; status: string; requestedAt: string; processedAt: string | null; paymentReference: string | null; adminNote: string | null }
