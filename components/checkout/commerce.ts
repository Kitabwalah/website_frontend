/**
 * Commerce API for the web: the same endpoints and bodies as the app's
 * src/api/{ordersApi,addressApi,deliveryApi,couponApi,cartApi}.ts. Every money
 * field is a fixed-2 rupee string from the server; nothing here computes a total.
 */
import { api, ApiError } from "@/lib/api";
import { BROWSER_API_BASE } from "@/lib/config";
import { useAuth } from "@/lib/auth";
import type { GatewayIntent } from "@/lib/payments";
import type { ProductCard } from "@/lib/types";

/* --------------------------------- Address --------------------------------- */

export interface AddressView {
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
  country: string;
  latitude: number | null;
  longitude: number | null;
  isDefault: boolean;
}

export interface AddressInput {
  label?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  pincode: string;
  country?: string;
  latitude?: number;
  longitude?: number;
  isDefault?: boolean;
}

export const addressApi = {
  list: async () => {
    const d = await api<AddressView[] | { addresses?: AddressView[]; items?: AddressView[] }>("/users/addresses");
    return Array.isArray(d) ? d : d.addresses ?? d.items ?? [];
  },
  create: (body: AddressInput) => api<AddressView>("/users/addresses", { method: "POST", body }),
  update: (id: number, body: Partial<AddressInput>) => api<AddressView>(`/users/addresses/${id}`, { method: "PUT", body }),
  remove: (id: number) => api(`/users/addresses/${id}`, { method: "DELETE" }),
};

export function addressName(a: Pick<AddressView, "firstName" | "lastName">) {
  return [a.firstName, a.lastName].filter(Boolean).join(" ");
}
export function addressOneLine(a: Pick<AddressView, "addressLine1" | "addressLine2" | "city" | "state" | "pincode">) {
  return [a.addressLine1, a.addressLine2, a.city, a.state].filter(Boolean).join(", ") + ` ${a.pincode}`;
}

/* ------------------------------ Delivery checks ------------------------------ */

export interface ServiceabilityData {
  pincode: string;
  deliverable: boolean;
  sameDayEligible: boolean;
  sameDayProducts?: boolean;
  zone: string | null;
  codAvailable: boolean;
  city: { id: number; name: string; slug: string } | null;
  message: string;
  state?: string | null;
  district?: string | null;
}

export const deliveryApi = {
  serviceability: (pincode: string) => api<ServiceabilityData>(`/delivery/serviceability/${encodeURIComponent(pincode)}`),
  promise: (pincode: string, productIds: number[]) =>
    api<DeliveryPromiseRaw>("/catalog/delivery-promise", { query: { pincode, productIds: productIds.length ? productIds.join(",") : undefined } }),
};

export interface DeliveryPromiseRaw {
  pincode: string;
  deliverable: boolean;
  lane?: string | null;
  reason?: string | null;
  standard: { fromDate: string | null; byDate: string | null; label: string; charge: string | null; freeDeliveryAbove: string | null } | null;
  sameDay: {
    available: boolean;
    charge: string | null;
    cutoff: string | null;
    orderWithinMinutes: number | null;
    deliverBy: string | null;
    label: string;
    productIds: number[];
  } | null;
}

/* ---------------------------------- Quote ---------------------------------- */

export type PaymentMethod = "razorpay" | "cashfree" | "wallet" | "cod";
export type DeliveryOption = "standard" | "same_day";

export interface QuoteInput {
  deliveryAddressId: number;
  paymentMethod: PaymentMethod;
  couponCode?: string;
  useWallet?: boolean;
  deliveryOption?: DeliveryOption;
  partialCod?: boolean;
  autoCouponCode?: string;
}

export interface QuoteExcludedItem {
  productId: number;
  title: string;
  message: string;
}

export interface QuoteResponse {
  destination: {
    addressId: number;
    pincode: string;
    city: { id: number; name: string; slug: string } | null;
    codAvailable: boolean;
    codType: string | null;
    codReason?: string | null;
    payment?: {
      mode: "cod" | "partial_cod" | "prepaid_only" | "not_deliverable";
      codAvailable: boolean;
      partialCod: { advance: string; due: string; provisional: boolean; available?: boolean; unavailableReason?: string | null } | null;
      splitCod?: { available: boolean; advance: string; due: string; provisional: boolean; reason: string | null; unavailableReason: string | null } | null;
      reason: string | null;
    };
  };
  summary: {
    city: { id: number; name: string; slug: string } | null;
    vendors: {
      vendorId: number;
      storeName: string;
      vacationMode: boolean;
      lines: { productId: number; title: string; quantity: number; unitPrice: string; netAmount: string; primaryImage: string | null }[];
      grossSubtotal: string;
      netSubtotal: string;
    }[];
    itemsSubtotal: string;
    discountAmount: string;
    netSubtotal: string;
    gstAmount: string;
    delivery: { zone: string; freeThreshold: string | null; freeDeliveryApplied: boolean; fee: string };
    deliveryFee: string;
    codCharge: string;
    codChargeIfCod?: string;
    platformFee: string;
    total: string;
    wallet: { requested: boolean; balance: string; applied: string; shortfall: string; promptAddMoney: boolean };
    payable: string;
    payablePaise: number;
    orders?: { source: string; total: string }[];
    coupon: {
      code: string;
      applied: boolean;
      discountAmount: string;
      message: string | null;
      autoApplied?: boolean;
      note?: string | null;
      excludedItems?: QuoteExcludedItem[];
    } | null;
    prepaidOffer?: {
      percent: string;
      applied: boolean;
      discountAmount: string;
      potentialDiscount: string;
      reason: string | null;
      message: string | null;
    } | null;
    unavailableVendors: { vendorId: number; storeName: string; message: string }[];
  };
  payment: {
    requestedMethod: PaymentMethod;
    effectiveMethod: PaymentMethod;
    walletCoversAll: boolean;
    requiresOnlinePayment: boolean;
    amountToCollect: string;
    amountToCollectPaise: number;
    blockedReason: string | null;
    message: string | null;
    partialCod?: { advance: string; dueOnDelivery: string } | null;
  };
  delivery?: { option: DeliveryOption; label: string | null; charge: string | null; sameDayDeliverBy: string | null } | null;
}

function quoteBody(q: QuoteInput) {
  const body: Record<string, unknown> = { deliveryAddressId: q.deliveryAddressId, paymentMethod: q.paymentMethod };
  if (q.couponCode) body.couponCode = q.couponCode;
  if (q.useWallet !== undefined) body.useWallet = q.useWallet;
  if (q.partialCod) body.partialCod = true;
  if (q.autoCouponCode && !q.couponCode) body.autoCouponCode = q.autoCouponCode;
  // Standard is the server default, so only same_day is ever sent (as the app does)
  if (q.deliveryOption === "same_day") body.deliveryOption = "same_day";
  return body;
}

/** Why COD is refused for this quote (the server's words first), or null when it is allowed. Mirrors app services/codRestriction.ts. */
export function codUnavailableReason(q: QuoteResponse | null | undefined): string | null {
  if (!q?.destination || q.destination.codAvailable !== false) return null;
  if (q.destination.codReason) return q.destination.codReason;
  const blocked = q.payment?.blockedReason ?? "";
  const m = q.payment?.message;
  if (m && (/cod/i.test(blocked) || /cash on delivery|\bcod\b/i.test(m))) return m;
  return "Cash on delivery is not available for this order";
}

/* ---------------------------------- Orders ---------------------------------- */

export type OrderStatus = "pending" | "confirmed" | "processing" | "shipped" | "out_for_delivery" | "delivered" | "cancelled" | "return_requested" | "returned";

export interface OrderLine {
  id?: number;
  productId?: number;
  vendorId?: number;
  productName?: string;
  productImage?: string | null;
  unitPrice?: string;
  quantity?: number;
  totalPrice?: string;
  status?: string;
  condition?: string | null;
}

export interface OrderView {
  source?: "kitabwalah" | "usedbooks";
  checkoutRef?: string | null;
  id: number;
  orderNumber: string;
  invoiceNumber: string | null;
  status: OrderStatus;
  paymentStatus: "pending" | "paid" | "failed" | "refunded" | "partially_refunded";
  paymentMethod: PaymentMethod;
  isCod: boolean;
  payment?: { type: "cod" | "prepaid"; label: string };
  partialCod?: { advance: string; dueOnDelivery: string; advancePaid: boolean; label: string; stage?: string } | null;
  canPayOnline?: boolean;
  payOnlineAmount?: string | null;
  payOnlineSaves?: string | null;
  delivery?: {
    type: "same_day" | "normal";
    expectedBy: string | null;
    deliveredAt: string | null;
    displayLabel?: string | null;
    isLate?: boolean;
    sameDay?: { deliverBy: string | null; courierName: string | null; courierPhone: string | null } | null;
  };
  tracking?: {
    stage: string;
    label: string;
    step: number;
    at: string | null;
    detail: string | null;
    courierName: string | null;
    trackingId: string | null;
    trackingUrl: string | null;
    nextStep: string | null;
    etaLabel: string | null;
  } | null;
  couponCode: string | null;
  totals: {
    subtotal: string;
    discountAmount: string;
    gstAmount: string;
    shippingAmount: string;
    codCharge: string;
    platformFee: string;
    walletAmountUsed: string;
    total: string;
    amountDue: string;
  };
  items: OrderLine[];
  vendors: { vendorId: number; storeName: string | null; invoiceNumber: string | null; status: OrderStatus }[];
  shippingAddress: {
    addressType?: string;
    name?: string;
    phone?: string;
    addressLine1?: string;
    addressLine2?: string | null;
    city?: string;
    state?: string;
    pincode?: string;
  } | null;
  customerNote: string | null;
  refundAmount: string | null;
  refundedAt: string | null;
  cancelledAt: string | null;
  cancellationReason: string | null;
  placedAt: string;
  updatedAt: string;
}

export interface PlacedOrder {
  order: OrderView;
  payment: GatewayIntent | null;
  checkoutRef?: string | null;
  usedBooksOrder?: { id: number; orderNumber: string } | null;
  expiresInMinutes?: number;
}

export interface OrdersPage {
  orderCount?: number;
  orders: OrderView[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

const srcQuery = (source?: string) => (source === "usedbooks" ? { source } : undefined);

export const ordersApi = {
  quote: (q: QuoteInput) => api<QuoteResponse>("/orders/quote", { method: "POST", body: quoteBody(q) }),
  place: (q: QuoteInput & { customerNote?: string; contactPhone?: string }, idempotencyKey: string) => {
    const body = quoteBody(q);
    if (q.customerNote) body.customerNote = q.customerNote;
    if (q.contactPhone) body.contactPhone = q.contactPhone;
    return api<PlacedOrder>("/orders", { method: "POST", body, headers: { "Idempotency-Key": idempotencyKey } });
  },
  list: (q: { page?: number; limit?: number; status?: string }) => api<OrdersPage>("/orders", { query: q }),
  get: (id: number | string, source?: string) => api<OrderView>(`/orders/${id}`, { query: srcQuery(source) }),
  paymentIntent: async (id: number | string, source?: string) => {
    const d = await api<{ payment?: GatewayIntent; expiresInMinutes?: number } & Partial<GatewayIntent>>(`/orders/${id}/payment-intent`, { query: srcQuery(source) });
    return { intent: d.payment && typeof d.payment === "object" ? d.payment : (d as GatewayIntent), expiresInMinutes: d.expiresInMinutes };
  },
  payOnline: async (id: number | string) => {
    const d = await api<{ payment?: GatewayIntent; codChargeSaved?: string } & Partial<GatewayIntent>>(`/orders/${id}/pay-online`, { method: "POST", body: {} });
    return { intent: d.payment && typeof d.payment === "object" ? d.payment : (d as GatewayIntent), codChargeSaved: d.codChargeSaved };
  },
  cancel: (id: number | string, body: { reason?: string; refundMethod?: "wallet" | "original_payment" }, source?: string) =>
    api<{ order: OrderView; refund: { method: string; amount: string; settled: boolean; message: string } | null }>(`/orders/${id}/cancel`, {
      method: "PUT",
      body,
      query: srcQuery(source),
    }),
};

export const CANCELLABLE: OrderStatus[] = ["pending", "confirmed", "processing"];

/** GET a PDF with the session token and save it (invoice, credit note). */
export async function downloadPdf(path: string, query: Record<string, string | number | undefined>, fallbackName: string) {
  const token = useAuth.getState().token;
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== "") qs.set(k, String(v));
  const res = await fetch(`${BROWSER_API_BASE}${path}${qs.toString() ? `?${qs}` : ""}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  const type = res.headers.get("content-type") ?? "";
  if (!res.ok || !type.includes("pdf")) {
    let msg = "The document could not be downloaded. Please try again.";
    try {
      const j = (await res.json()) as { message?: string | string[] };
      msg = Array.isArray(j.message) ? j.message[0] : j.message ?? msg;
    } catch {
      /* not JSON */
    }
    throw new ApiError(res.status, [msg], null);
  }
  const blob = await res.blob();
  const cd = res.headers.get("content-disposition") ?? "";
  const m = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(cd);
  const name = m ? decodeURIComponent(m[1].trim()) : fallbackName;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/* ------------------------------ Shipments ------------------------------ */

export interface Shipment {
  id: number | string;
  orderId: number | string | null;
  contents?: { productName: string; quantity: number }[];
  collectOnDelivery?: string;
  deliveryType?: string;
  status: string;
  trackingId?: string | null;
  estimatedDeliveryDate?: string | null;
  actualDeliveredAt?: string | null;
  failedReason?: string | null;
  rescheduledFor?: string | null;
  deliveryOtp?: string | null;
  otpVerifiedAt?: string | null;
  deliveryPerson?: { name: string; phone: string } | null;
  courierName?: string | null;
  trackingUrl?: string | null;
  events?: { status: string | null; label: string; location: string | null; remarks: string | null; occurredAt: string }[];
}

export async function getShipments(orderId: number | string, source?: string): Promise<Shipment[]> {
  const d = await api<Shipment[] | { shipments?: Shipment[]; data?: Shipment[] }>(`/delivery/orders/${orderId}/shipments`, { query: srcQuery(source) });
  return Array.isArray(d) ? d : d.shipments ?? d.data ?? [];
}

/* ------------------------------ Coupons ------------------------------ */

export interface AvailableCoupon {
  id: number;
  code: string;
  description: string | null;
  type: "percentage" | "fixed_amount";
  value: string;
  minOrderAmount: string | null;
  maxDiscountAmount: string | null;
  isFirstOrderOnly: boolean;
  validFrom: string | null;
  validUntil: string | null;
  terms?: string[];
  autoApply?: boolean;
  prepaidOnly?: boolean;
}

export interface UsedCoupon {
  id: number;
  code: string;
  description: string | null;
  type: "percentage" | "fixed_amount";
  value: string;
  discountApplied: string;
  orderId: number | null;
  usedAt: string;
}

export async function getCoupons() {
  const d = await api<{ available?: AvailableCoupon[]; used?: UsedCoupon[] }>("/users/coupons");
  return { available: d.available ?? [], used: d.used ?? [] };
}

export function couponHeadline(c: Pick<AvailableCoupon, "type" | "value" | "maxDiscountAmount">) {
  const v = Number(c.value);
  if (c.type === "percentage") return `${Number.isInteger(v) ? v : v.toFixed(1)}% off${c.maxDiscountAmount ? ` up to ₹${Number(c.maxDiscountAmount)}` : ""}`;
  return `₹${Number.isInteger(v) ? v : v.toFixed(2)} off`;
}

/* ------------------------------ Recommendations ------------------------------ */

export interface CartRails {
  completeTheSet: { product: ProductCard; reason: string }[];
  freeDelivery: { remaining: number; threshold: string; items: ProductCard[] } | null;
  forYou: ProductCard[];
  bestsellers: ProductCard[];
  under199: ProductCard[];
}

export async function getCartRails(q: { city?: string; addressId?: number; deliveryOption?: DeliveryOption }): Promise<CartRails> {
  const run = (city?: string) =>
    api<Partial<CartRails>>("/cart/recommendations", {
      query: { city, addressId: q.addressId, deliveryOption: q.deliveryOption },
    });
  let d: Partial<CartRails>;
  try {
    d = await run(q.city);
  } catch (e) {
    if (q.city && e instanceof ApiError && /unknown city/i.test(e.message)) d = await run();
    else throw e;
  }
  const arr = (v: unknown) => (Array.isArray(v) ? (v as ProductCard[]) : []);
  const fd = d.freeDelivery;
  return {
    completeTheSet: Array.isArray(d.completeTheSet) ? d.completeTheSet.filter((x) => x?.product?.id && x.reason) : [],
    freeDelivery: fd && Number(fd.remaining) > 0 && arr(fd.items).length ? { remaining: Math.ceil(Number(fd.remaining)), threshold: String(fd.threshold ?? ""), items: arr(fd.items) } : null,
    forYou: arr(d.forYou),
    bestsellers: arr(d.bestsellers),
    under199: arr(d.under199),
  };
}
