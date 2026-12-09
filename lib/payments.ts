"use client";
/**
 * Razorpay Standard Checkout for the web (the app uses the native SDK; the
 * backend contract is identical). OWNED BY the commerce workstream.
 *
 * Flow (backend docs/PAYMENT_FLOW.md, PAYMENT_VERIFY_API.md):
 *   1. The server creates the gateway order: POST /orders (data.payment),
 *      GET /orders/:id/payment-intent (retry), POST /orders/:id/pay-online,
 *      POST /users/wallet/topup, POST /gift-cards. Never synthesise ids or amounts.
 *   2. Open checkout.js with that intent.
 *   3. Forward Razorpay's three success fields verbatim to the matching verify
 *      endpoint. Only the server's `confirmed` / `credited` / `issued` means paid;
 *      the client callback alone never does. The webhook is the fallback, so
 *      when verify fails we poll the order before calling it a failure.
 */
import { api } from "./api";

export interface GatewayIntent {
  gateway: "razorpay" | "cashfree" | string;
  gatewayOrderId: string;
  amountPaise: number;
  currency: string;
  keyId?: string;
  paymentSessionId?: string;
}

export interface RazorpaySuccess {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

export type CheckoutResult =
  | { status: "success"; response: RazorpaySuccess }
  | { status: "dismissed" }
  | { status: "failed"; message: string };

interface RazorpayInstance {
  open: () => void;
  on: (event: string, cb: (r: { error?: { description?: string; reason?: string } }) => void) => void;
}
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

const SCRIPT = "https://checkout.razorpay.com/v1/checkout.js";
/** The last failure Razorpay reported inside the open window (shown after a dismiss). */
let lastFailure: string | null = null;
let loading: Promise<void> | null = null;

export function loadRazorpay(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("Payments run in the browser only."));
  if (window.Razorpay) return Promise.resolve();
  if (loading) return loading;
  loading = new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SCRIPT;
    s.async = true;
    s.onload = () => (window.Razorpay ? resolve() : reject(new Error("Payment window failed to load.")));
    s.onerror = () => {
      loading = null;
      reject(new Error("Could not reach Razorpay. Check your connection and try again."));
    };
    document.head.appendChild(s);
  });
  return loading;
}

/** Throws when the intent is not something checkout can be opened with. */
export function assertIntent(raw: unknown, what = "payment"): GatewayIntent {
  const r = raw as Partial<GatewayIntent> | null;
  if (!r || !r.gatewayOrderId || typeof r.amountPaise !== "number") {
    throw new Error(`Unable to start the ${what}: the payment details from the server were incomplete.`);
  }
  const gateway = r.gateway || "razorpay";
  if (gateway !== "razorpay") throw new Error("This payment can only be completed in the Kitabwalah app.");
  if (!r.keyId) throw new Error(`Unable to start the ${what}: the Razorpay key is missing from the server response.`);
  return { gateway, gatewayOrderId: String(r.gatewayOrderId), amountPaise: r.amountPaise, currency: r.currency || "INR", keyId: r.keyId };
}

export async function openRazorpay(
  intent: GatewayIntent,
  opts: { description: string; prefill?: { name?: string | null; email?: string | null; contact?: string | null } } = { description: "Kitabwalah order" },
): Promise<CheckoutResult> {
  await loadRazorpay();
  const Rzp = window.Razorpay;
  if (!Rzp) return { status: "failed", message: "Payment window failed to load." };
  return new Promise<CheckoutResult>((resolve) => {
    let settled = false;
    const done = (r: CheckoutResult) => {
      if (settled) return;
      settled = true;
      resolve(r);
    };
    const prefill: Record<string, string> = {};
    if (opts.prefill?.name) prefill.name = opts.prefill.name;
    if (opts.prefill?.email) prefill.email = opts.prefill.email;
    if (opts.prefill?.contact) prefill.contact = opts.prefill.contact;
    const rzp = new Rzp({
      key: intent.keyId,
      order_id: intent.gatewayOrderId,
      amount: intent.amountPaise,
      currency: intent.currency || "INR",
      name: "Kitabwalah",
      description: opts.description,
      prefill,
      theme: { color: "#FED11C" },
      retry: { enabled: true, max_count: 3 },
      handler: (response: RazorpaySuccess) => done({ status: "success", response }),
      modal: { ondismiss: () => done({ status: "dismissed" }), confirm_close: true },
    });
    rzp.on("payment.failed", (r) => {
      // Razorpay keeps the window open for a retry; we only remember the reason.
      lastFailure = r?.error?.description ?? "The payment did not go through.";
    });
    rzp.open();
  });
}

export function takeLastFailure(): string | null {
  const m = lastFailure;
  lastFailure = null;
  return m;
}

/* ------------------------------ Order payments ------------------------------ */

export interface PaymentVerification {
  verified: boolean;
  confirmed: boolean;
  alreadyConfirmed: boolean;
  outcome: "confirmed" | "already_confirmed" | "not_confirmable";
  orderId: number;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  message: string | null;
}

export function verifyOrderPayment(r: RazorpaySuccess) {
  return api<PaymentVerification>("/payments/verify", {
    method: "POST",
    body: { razorpay_payment_id: r.razorpay_payment_id, razorpay_order_id: r.razorpay_order_id, razorpay_signature: r.razorpay_signature },
  });
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Webhook fallback: poll GET /orders/:id until it reads paid (or time runs out). */
export async function waitForOrderPaid(orderId: number | string, tries = 8): Promise<boolean> {
  for (let i = 0; i < tries; i++) {
    try {
      const o = await api<{ paymentStatus?: string; partialCod?: { advancePaid?: boolean } | null }>(`/orders/${orderId}`);
      if (o.paymentStatus === "paid" || o.partialCod?.advancePaid) return true;
    } catch {
      /* keep polling */
    }
    await sleep(2500);
  }
  return false;
}

export type OrderPayOutcome = { status: "paid" } | { status: "dismissed"; message: string | null } | { status: "failed"; message: string } | { status: "unconfirmed" };

/** Open checkout for an order's intent, verify, and fall back to polling. */
export async function payForOrder(
  orderId: number,
  rawIntent: unknown,
  prefill?: { name?: string | null; email?: string | null; contact?: string | null },
  description = "Kitabwalah order",
): Promise<OrderPayOutcome> {
  const intent = assertIntent(rawIntent);
  const r = await openRazorpay(intent, { description, prefill });
  if (r.status === "dismissed") return { status: "dismissed", message: takeLastFailure() };
  if (r.status === "failed") return { status: "failed", message: r.message };
  try {
    const v = await verifyOrderPayment(r.response);
    if (v.confirmed || v.alreadyConfirmed) return { status: "paid" };
  } catch {
    /* fall through to the webhook poll */
  }
  return (await waitForOrderPaid(orderId)) ? { status: "paid" } : { status: "unconfirmed" };
}

/** New v4 UUID for the Idempotency-Key header (one per checkout submission, reused on retries). */
export function newIdempotencyKey(): string {
  const c: Crypto | undefined = typeof crypto !== "undefined" ? crypto : undefined;
  if (c && typeof c.randomUUID === "function") return c.randomUUID();
  const b = new Uint8Array(16);
  if (c) c.getRandomValues(b);
  else for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256);
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
