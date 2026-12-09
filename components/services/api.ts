"use client";
/**
 * Browser calls for the app-service pages. Every route and body matches the
 * app's verified API modules (app/frontend/src/api/*, usedbooks/api/*).
 * Signed-in calls carry the session token through lib/api.
 */
import { api, buildQuery, ApiError } from "@/lib/api";
import { BROWSER_API_BASE } from "@/lib/config";
import { useAuth } from "@/lib/auth";
import type {
  Address,
  BookRequest,
  BookRequestList,
  Donation,
  DonationList,
  IssueCategory,
  IssueReport,
  Listing,
  OrderSummary,
  Paged,
  PrintDocument,
  PrintItemInput,
  PrintOrder,
  PrintOrderIntent,
  PrintPricing,
  PrintQuote,
  ResellerKyc,
  ResellerProfile,
  SellerBalance,
  SellerEarnings,
  SellerOrder,
  SellerWithdrawal,
  Serviceability,
  SupportTicket,
  UsedBookCard,
  UsedBookDetail,
  UsedCategory,
  UsedPage,
  UsedSort,
  BookCondition,
} from "./types";

function newKey(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/** Multipart upload with progress (fetch has no upload progress), same envelope rules as api(). */
export function uploadFile<T>(path: string, file: File, opts: { query?: Record<string, string>; onProgress?: (f: number) => void; signal?: AbortSignal } = {}): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${BROWSER_API_BASE}${path}${buildQuery(opts.query)}`);
    const token = useAuth.getState().token;
    if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.setRequestHeader("Accept", "application/json");
    xhr.timeout = 5 * 60 * 1000;
    if (opts.onProgress) xhr.upload.onprogress = (e) => e.lengthComputable && opts.onProgress!(Math.min(1, e.loaded / e.total));
    const fail = (status: number, body: unknown) => {
      const b = body as { message?: unknown } | null;
      const m = Array.isArray(b?.message) ? b!.message.map(String) : typeof b?.message === "string" ? [b.message] : [];
      const fallback = status === 413 ? "This file is too large." : status === 415 ? "This file type is not accepted." : status === 503 ? "Uploads are unavailable right now. Please try again later." : "Upload failed. Please try again.";
      reject(new ApiError(status, m.length ? m : [fallback], body));
    };
    xhr.onload = () => {
      let json: unknown = null;
      try {
        json = xhr.responseText ? JSON.parse(xhr.responseText) : null;
      } catch {
        json = null;
      }
      if (xhr.status >= 200 && xhr.status < 300 && (json as { success?: boolean } | null)?.success !== false) {
        resolve(((json as { data?: T })?.data ?? json) as T);
      } else {
        if (xhr.status === 401) useAuth.getState().openLogin("Your session expired. Please log in again.");
        fail(xhr.status, json);
      }
    };
    xhr.onerror = () => fail(0, null);
    xhr.ontimeout = () => fail(0, null);
    if (opts.signal) opts.signal.addEventListener("abort", () => xhr.abort());
    xhr.onabort = () => reject(new DOMException("Aborted", "AbortError"));
    const fd = new FormData();
    fd.append("file", file, file.name);
    xhr.send(fd);
  });
}

/* ---------------- Delivery ---------------- */
export const deliveryApi = {
  check: (pincode: string) => api<Serviceability>(`/delivery/serviceability/${encodeURIComponent(pincode)}`),
};

/** BE-13: printing is offered only where `printEnabled` (and the pincode is deliverable). */
export function isPrintAvailable(s: Serviceability | null | undefined): boolean {
  if (!s) return false;
  return typeof s.printEnabled === "boolean" ? s.printEnabled && s.deliverable !== false : !!s.deliverable;
}

/* ---------------- Print ---------------- */
export const printApi = {
  pricing: () => api<PrintPricing>("/print/pricing"),
  quote: (items: PrintItemInput[], addressId?: number | null) => api<PrintQuote>("/print/quote", { method: "POST", body: addressId ? { items, addressId } : { items } }),
  upload: (file: File, onProgress?: (f: number) => void, signal?: AbortSignal) => uploadFile<PrintDocument>("/print/documents", file, { onProgress, signal }),
  documents: async () => {
    const d = await api<PrintDocument[] | { items: PrintDocument[] }>("/print/documents");
    return Array.isArray(d) ? d : d?.items ?? [];
  },
  place: (body: { deliveryAddressId: number; paymentMethod: "razorpay" | "wallet"; items: PrintItemInput[]; customerNote?: string }, idempotencyKey: string) =>
    api<PrintOrderIntent>("/print/orders", { method: "POST", body, headers: { "Idempotency-Key": idempotencyKey } }),
  verify: (body: { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }) =>
    api<{ confirmed: boolean; outcome: string; message: string | null; order: PrintOrder }>("/print/orders/verify", { method: "POST", body }),
  orders: (page = 1, status?: string) => api<Paged<PrintOrder>>("/print/orders", { query: { page, limit: 20, status } }),
  order: (id: number | string) => api<PrintOrder>(`/print/orders/${encodeURIComponent(String(id))}`),
  /** GST invoice PDF of a paid print order (raw PDF, so fetched as a blob with the session token). */
  invoice: async (id: number) => {
    const token = useAuth.getState().token;
    const res = await fetch(`${BROWSER_API_BASE}/print/orders/${encodeURIComponent(String(id))}/invoice`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    if (!res.ok) throw new ApiError(res.status, [res.status === 404 ? "No invoice for this order yet." : "Could not download the invoice."], null);
    return res.blob();
  },
  documentLink: (id: number) => api<{ url: string }>(`/print/documents/${id}/link`),
  newKey,
};

export const accountApi = {
  addresses: async () => {
    const d = await api<Address[] | { items?: Address[]; addresses?: Address[] }>("/users/addresses");
    return Array.isArray(d) ? d : d?.addresses ?? d?.items ?? [];
  },
  walletBalance: async () => {
    const d = await api<{ balance?: string; data?: { balance?: string } }>("/users/wallet", { query: { limit: 1 } });
    return Number(d?.balance ?? d?.data?.balance ?? 0) || 0;
  },
  orders: async (limit = 5) => {
    const d = await api<{ orders?: OrderSummary[]; items?: OrderSummary[] }>("/orders", { query: { page: 1, limit } });
    return d?.orders ?? d?.items ?? [];
  },
};

/* ---------------- Uploads (images) ---------------- */
export const uploadsApi = {
  image: (file: File, purpose: "usedbook" | "request" | "review" | "return" | "profile") =>
    uploadFile<{ url: string; key: string }>("/uploads/images", file, { query: { purpose } }),
};

/* ---------------- Used books ---------------- */
export interface UsedFilters {
  q?: string;
  categorySlug?: string;
  conditions?: BookCondition[];
  minPrice?: number;
  maxPrice?: number;
  sort?: UsedSort;
}
export function usedQuery(f: UsedFilters, page = 1, limit = 20) {
  const q: Record<string, string | number> = { page, limit };
  const s = f.q?.trim();
  if (s && s.length >= 2) q.q = s.slice(0, 255);
  if (f.categorySlug) q.categorySlug = f.categorySlug;
  if (f.conditions?.length) q.condition = f.conditions.join(",");
  if (f.minPrice) q.minPrice = f.minPrice;
  if (f.maxPrice) q.maxPrice = f.maxPrice;
  if (f.sort && (f.sort !== "relevance" || q.q)) q.sort = f.sort;
  return q;
}
export const usedApi = {
  list: (f: UsedFilters, page = 1, limit = 20) => api<UsedPage<UsedBookCard>>("/usedbooks/books", { query: usedQuery(f, page, limit) }),
  book: (slug: string) => api<UsedBookDetail>(`/usedbooks/books/${encodeURIComponent(slug)}`),
  categories: () => api<UsedCategory[]>("/usedbooks/categories"),
};

export const listingsApi = {
  list: (status?: string, page = 1) => api<UsedPage<Listing>>("/resellers/books", { query: { page, limit: 20, status } }),
  create: (body: Record<string, unknown>) => api<Listing>("/resellers/books", { method: "POST", body }),
  setStatus: (id: number, status: "paused" | "listed") => api<Listing>(`/resellers/books/${id}/status`, { method: "PATCH", body: { status } }),
};

/* ---------------- Donations ---------------- */
export const donationsApi = {
  list: (page = 1) => api<DonationList>("/donations", { query: { page, limit: 20 } }),
  create: (body: { booksCount: number; name: string; phone: string; address: string; city?: string; pincode: string; mapsLink?: string; note?: string }) =>
    api<Donation>("/donations", { method: "POST", body }),
  cancel: (id: number) => api<Donation>(`/donations/${id}/cancel`, { method: "PATCH" }),
};

/* ---------------- Book requests ---------------- */
export const bookRequestsApi = {
  list: (page = 1) => api<BookRequestList>("/book-requests", { query: { page, limit: 20 } }),
  get: (id: number) => api<BookRequest>(`/book-requests/${id}`),
  create: (body: Record<string, unknown>) => api<BookRequest>("/book-requests", { method: "POST", body }),
  message: (id: number, body: string) => api<BookRequest>(`/book-requests/${id}/messages`, { method: "POST", body: { body } }),
  cancel: (id: number) => api<BookRequest>(`/book-requests/${id}/cancel`, { method: "POST" }),
  acceptOffer: (id: number) => api<{ cart?: unknown }>(`/book-requests/${id}/accept-offer`, { method: "POST" }),
};

/* ---------------- Support ---------------- */
export const supportApi = {
  tickets: (page = 1) => api<Paged<SupportTicket>>("/support/tickets", { query: { page, limit: 20 } }),
  ticket: (id: number) => api<SupportTicket>(`/support/tickets/${id}`),
  create: (body: { subject: string; message: string; orderId?: number }) => api<SupportTicket>("/support/tickets", { method: "POST", body }),
  reply: (id: number, body: string) => api<SupportTicket>(`/support/tickets/${id}/messages`, { method: "POST", body: { body } }),
  close: (id: number) => api<SupportTicket>(`/support/tickets/${id}/close`, { method: "PATCH", body: {} }),
  issues: (page = 1) => api<Paged<IssueReport>>("/support/issues", { query: { page, limit: 20 } }),
  reportIssue: (body: { category: IssueCategory; description: string; orderId?: number }) => api<IssueReport>("/support/issues", { method: "POST", body }),
};

/* ---------------- Leads (works signed in or out; 5 a minute per client) ---------------- */
export type LeadType = "enterprise" | "advertise";
export interface LeadBody { type: LeadType; name: string; phone?: string; email?: string; organization?: string; city?: string; message?: string }
export const leadsApi = {
  create: (body: LeadBody | (Omit<LeadBody, "type"> & { type: string })) => api<{ id: number }>("/leads", { method: "POST", body }),
};

const INDIAN_MOBILE = /^[6-9]\d{9}$/;
export function normalizeMobile(v: string | null | undefined): string {
  let d = String(v ?? "").replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return INDIAN_MOBILE.test(d) ? d : "";
}
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* ---------------- Resellers ---------------- */
export const resellerApi = {
  profile: () => api<ResellerProfile>("/resellers/profile"),
  register: (referralCode?: string) => api<ResellerProfile>("/resellers/register", { method: "POST", body: referralCode ? { referralCode } : {} }),
  kyc: () => api<ResellerKyc>("/resellers/kyc"),
  kycDocument: (file: File) => uploadFile<{ key: string }>("/resellers/kyc/document", file),
  submitKyc: (body: Record<string, unknown>) => api<ResellerKyc>("/resellers/kyc", { method: "POST", body }),
  orders: (page = 1) => api<Paged<SellerOrder>>("/resellers/orders", { query: { page, limit: 20 } }),
  earnings: () => api<SellerEarnings>("/resellers/orders/earnings"),
  balance: () => api<SellerBalance>("/resellers/orders/withdrawals/balance"),
  withdrawals: (page = 1) => api<Paged<SellerWithdrawal>>("/resellers/orders/withdrawals", { query: { page, limit: 20 } }),
  withdraw: (amountPaise: number) => api<SellerWithdrawal>("/resellers/orders/withdrawals", { method: "POST", body: { amountPaise } }),
};

/**
 * Leads for types the backend may not accept yet ('contact', 'newsletter').
 * Today LEAD_TYPES is enterprise | advertise; until the backend adds these,
 * a 400 on `type` resends as 'enterprise' with a clear tag in the message so
 * the admin team still gets it (see the workstream report).
 */
export async function createTaggedLead(type: "contact" | "newsletter", body: Omit<LeadBody, "type">) {
  try {
    return await leadsApi.create({ ...body, type });
  } catch (e) {
    const m = e instanceof ApiError ? e.messages.join(" ") : "";
    if (!(e instanceof ApiError) || e.status !== 400 || !/type/i.test(m)) throw e;
    const tag = type === "newsletter" ? "[Website newsletter signup]" : "[Website contact form]";
    return leadsApi.create({ ...body, type: "enterprise", message: `${tag}${body.message ? `\n${body.message}` : ""}`.slice(0, 5000) });
  }
}
