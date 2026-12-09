"use client";
/**
 * Print store, same flow as the app's PrintStoreScreen + SelectPaymentMethod
 * (PRINT context): check the pincode (printEnabled), upload PDF/DOCX
 * (POST /print/documents), pick options, price with POST /print/quote
 * (GST-inclusive, never recomputed here), then place POST /print/orders with a
 * saved address and wallet or Razorpay. Print orders are separate from the
 * product cart, exactly as in the app.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useLocation } from "@/lib/location";
import { assertIntent, openRazorpay, takeLastFailure } from "@/lib/payments";
import { cn } from "@/lib/format";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/primitives";
import { toast } from "@/components/ui/Toast";
import { accountApi, deliveryApi, isPrintAvailable, printApi } from "../api";
import { Chips, ErrorNote, InfoNote, LoginPrompt, Panel, Select, Textarea, rupeesFromPaise, useSignedIn } from "../ui";
import {
  PRINT_BINDING_LABELS,
  PRINT_DOCX,
  PRINT_MAX_BYTES,
  PRINT_PAPER_LABELS,
  PRINT_PDF,
  type PrintBinding,
  type PrintColourMode,
  type PrintItemInput,
  type PrintPaperSize,
  type PrintSide,
} from "../types";

interface Doc {
  documentId: number;
  name: string;
  sizeBytes: number;
  pages: number;
  serverPages: number | null;
}
interface Uploading {
  key: string;
  name: string;
  progress: number;
}

const formatBytes = (b: number) => (b >= 1024 * 1024 ? `${(b / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

function mimeOf(f: File): string | null {
  if (f.type === PRINT_PDF || f.type === PRINT_DOCX) return f.type;
  const n = f.name.toLowerCase();
  if (n.endsWith(".pdf")) return PRINT_PDF;
  if (n.endsWith(".docx")) return PRINT_DOCX;
  return null;
}

export function PrintStore() {
  const { ready, signedIn } = useSignedIn();
  const userId = useAuth((s) => s.user?.id);
  const locPin = useLocation((s) => s.pincode);
  const [pinInput, setPinInput] = useState("");
  const [pin, setPin] = useState<string | null>(null);
  const effectivePin = pin ?? locPin ?? null;

  const svc = useQuery({
    queryKey: ["serviceability", effectivePin],
    queryFn: () => deliveryApi.check(effectivePin!),
    enabled: !!effectivePin && /^\d{6}$/.test(effectivePin),
    staleTime: 5 * 60_000,
  });
  const available = svc.data ? isPrintAvailable(svc.data) : null;

  const pricing = useQuery({ queryKey: ["print-pricing", userId], queryFn: printApi.pricing, enabled: signedIn, staleTime: 5 * 60_000 });
  const limits = pricing.data?.limits ?? { maxPages: 2000, maxCopies: 100, maxItems: 20 };

  // Options. Starting values follow the backend's isDefault flags, else the app's (B&W, A4, single, no binding).
  const [colour, setColour] = useState<PrintColourMode | null>(null);
  const [paper, setPaper] = useState<PrintPaperSize | null>(null);
  const [side, setSide] = useState<PrintSide | null>(null);
  const [binding, setBinding] = useState<PrintBinding | null>(null);
  const def = pricing.data?.rates.find((r) => r.isDefault);
  const defBinding = pricing.data?.binding.find((b) => b.isDefault)?.binding;
  const colourMode = colour ?? def?.colourMode ?? "bw";
  const paperSize = paper ?? def?.paperSize ?? "a4";
  const printSide = side ?? def?.side ?? "single";
  const bindingType = binding ?? defBinding ?? "none";
  const [copies, setCopies] = useState(1);
  const [landscape, setLandscape] = useState(false);
  const [instructions, setInstructions] = useState("");

  const [docs, setDocs] = useState<Doc[]>([]);
  const [uploading, setUploading] = useState<Uploading[]>([]);
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  // A different account signed in: the uploads belong to the previous one.
  const prevUser = useRef(userId);
  useEffect(() => {
    if (prevUser.current === userId) return;
    prevUser.current = userId;
    setDocs([]);
  }, [userId]);

  const rateFor = (c: PrintColourMode) => pricing.data?.rates.find((r) => r.colourMode === c && r.paperSize === paperSize && r.side === printSide) ?? null;
  const bindingCharge = (b: PrintBinding) => pricing.data?.binding.find((x) => x.binding === b) ?? null;
  const paperOptions = useMemo(() => {
    const sizes = new Set((pricing.data?.rates ?? []).filter((r) => r.ratePaise > 0).map((r) => r.paperSize));
    return (Object.keys(PRINT_PAPER_LABELS) as PrintPaperSize[]).filter((p) => sizes.size === 0 || sizes.has(p));
  }, [pricing.data]);

  const upload = async (files: File[]) => {
    if (!signedIn) return;
    const errs: string[] = [];
    const room = Math.max(0, limits.maxItems - docs.length - uploading.length);
    const accepted: File[] = [];
    for (const f of files) {
      if (!mimeOf(f)) errs.push(`${f.name}: only PDF and DOCX files can be printed.`);
      else if (f.size > PRINT_MAX_BYTES) errs.push(`${f.name}: larger than 50 MB.`);
      else if (accepted.length >= room) errs.push(`${f.name}: at most ${limits.maxItems} documents per order.`);
      else accepted.push(f);
    }
    setUploadErrors(errs);
    await Promise.all(
      accepted.map(async (f) => {
        const key = `${f.name}-${f.size}-${Math.random()}`;
        setUploading((u) => [...u, { key, name: f.name, progress: 0 }]);
        try {
          const d = await printApi.upload(f, (p) => setUploading((u) => u.map((x) => (x.key === key ? { ...x, progress: p } : x))));
          setDocs((cur) => [
            ...cur,
            { documentId: d.id, name: d.originalFilename || f.name, sizeBytes: d.sizeBytes ?? f.size, pages: Math.max(1, Math.min(limits.maxPages, d.pageCount || 1)), serverPages: d.pageCount ?? null },
          ]);
        } catch (e) {
          setUploadErrors((x) => [...x, `${f.name}: ${errorMessage(e, "upload failed")}`]);
        } finally {
          setUploading((u) => u.filter((x) => x.key !== key));
        }
      }),
    );
  };

  const items: PrintItemInput[] = useMemo(() => {
    const extra = [landscape ? "Orientation: landscape" : "", instructions.trim()].filter(Boolean).join(". ");
    return docs.map((d) => ({
      documentId: d.documentId,
      pages: d.pages,
      copies,
      colourMode,
      paperSize,
      side: printSide,
      binding: bindingType,
      ...(extra ? { instructions: extra.slice(0, 500) } : {}),
    }));
  }, [docs, copies, colourMode, paperSize, printSide, bindingType, landscape, instructions]);

  // Live price, debounced like the app (400ms).
  const [debouncedItems, setDebouncedItems] = useState(items);
  useEffect(() => {
    const t = setTimeout(() => setDebouncedItems(items), 400);
    return () => clearTimeout(t);
  }, [items]);
  const quote = useQuery({
    queryKey: ["print-quote", debouncedItems],
    queryFn: () => printApi.quote(debouncedItems),
    enabled: signedIn && debouncedItems.length > 0,
    retry: false,
  });
  const quoting = items !== debouncedItems || quote.isFetching;
  const q = items.length ? quote.data : undefined;
  const belowMinimum = !!q && !!pricing.data && (q.subtotalPaise ?? q.totalPaise) < pricing.data.minOrderPaise;

  const startingRate = useMemo(() => {
    const live = (pricing.data?.rates ?? []).filter((r) => r.ratePaise > 0 && r.side === "single");
    if (!live.length) return null;
    return live.reduce((m, r) => (r.ratePaise < m.ratePaise ? r : m)).rate;
  }, [pricing.data]);

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-8">
        <Panel title="Delivery pincode">
          <form
            className="flex flex-col gap-2 sm:flex-row sm:items-end"
            onSubmit={(e) => {
              e.preventDefault();
              if (/^\d{6}$/.test(pinInput)) setPin(pinInput);
            }}
          >
            <div className="sm:w-56">
              <Input
                label="Pincode"
                name="print-pin"
                inputMode="numeric"
                maxLength={6}
                placeholder={effectivePin ?? "6 digits"}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ""))}
              />
            </div>
            <Button type="submit" variant="secondary" disabled={!/^\d{6}$/.test(pinInput)}>
              Check
            </Button>
          </form>
          <div className="mt-3 text-sm" aria-live="polite">
            {!effectivePin ? (
              <p className="text-ink-3">Enter the pincode you want the prints delivered to.</p>
            ) : svc.isLoading ? (
              <p className="text-ink-3">Checking {effectivePin}...</p>
            ) : svc.isError ? (
              <ErrorNote text={errorMessage(svc.error, "Could not check this pincode.")} onRetry={() => svc.refetch()} />
            ) : available ? (
              <p className="flex items-center gap-1.5 font-semibold text-ok">
                <Icon name="check" size={16} strokeWidth={2.5} /> Printing delivers to {effectivePin}
              </p>
            ) : (
              <p className="font-semibold text-bad">Printing is not available for {effectivePin} yet. Try another pincode.</p>
            )}
          </div>
        </Panel>

        {!ready ? null : !signedIn ? (
          <LoginPrompt title="Log in to print" body="Uploads and prices are tied to your Kitabwalah account, the same one you use in the app." reason="Log in to upload documents for printing." />
        ) : available === false ? null : (
          <>
            <Panel title="Your documents" action={<span className="text-[12px] text-ink-3">PDF or DOCX, up to 50 MB each</span>}>
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  upload(Array.from(e.dataTransfer.files));
                }}
                className={cn("flex flex-col items-center rounded-md border-2 border-dashed px-4 py-8 text-center transition-colors", dragOver ? "border-ink bg-yellow-ground" : "border-line-strong bg-surface-2")}
              >
                <Icon name="upload" size={28} className="text-ink-3" />
                <p className="mt-2 text-[15px] font-semibold text-ink">Drop files here or choose from your device</p>
                <p className="text-[13px] text-ink-3">Up to {limits.maxItems} documents per order</p>
                <Button className="mt-4" onClick={() => fileRef.current?.click()} disabled={docs.length + uploading.length >= limits.maxItems}>
                  Choose files
                </Button>
                <input
                  ref={fileRef}
                  type="file"
                  className="sr-only"
                  multiple
                  accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  onChange={(e) => {
                    upload(Array.from(e.target.files ?? []));
                    e.target.value = "";
                  }}
                />
              </div>

              {uploadErrors.length ? (
                <ul className="mt-3 space-y-1 rounded-md bg-bad-ground px-3 py-2 text-[13px] text-bad" role="alert">
                  {uploadErrors.map((e) => (
                    <li key={e}>{e}</li>
                  ))}
                </ul>
              ) : null}

              {docs.length || uploading.length ? (
                <ul className="mt-3 divide-y divide-line rounded-md border border-line">
                  {docs.map((d) => (
                    <li key={d.documentId} className="flex flex-wrap items-center gap-3 px-3 py-2.5">
                      <Icon name="doc" size={22} className="shrink-0 text-ink-3" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14px] font-semibold text-ink">{d.name}</p>
                        <p className="text-[12px] text-ink-3">
                          {formatBytes(d.sizeBytes)}
                          {d.serverPages ? `, ${d.serverPages} pages found` : ", check the page count"}
                        </p>
                      </div>
                      <label className="flex items-center gap-2 text-[13px] text-ink-2">
                        Pages
                        <input
                          type="number"
                          min={1}
                          max={limits.maxPages}
                          value={d.pages}
                          onChange={(e) => {
                            const n = Math.max(1, Math.min(limits.maxPages, Math.floor(Number(e.target.value) || 1)));
                            setDocs((cur) => cur.map((x) => (x.documentId === d.documentId ? { ...x, pages: n } : x)));
                          }}
                          className="h-9 w-20 rounded-md border border-line-strong bg-surface px-2 text-right tabular-nums outline-none focus:border-ink-2"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => setDocs((cur) => cur.filter((x) => x.documentId !== d.documentId))}
                        className="grid h-9 w-9 place-items-center rounded-md text-ink-3 hover:bg-surface-2 hover:text-bad"
                        aria-label={`Remove ${d.name}`}
                      >
                        <Icon name="trash" size={18} />
                      </button>
                    </li>
                  ))}
                  {uploading.map((u) => (
                    <li key={u.key} className="px-3 py-2.5">
                      <div className="flex items-center justify-between gap-3 text-[13px]">
                        <span className="truncate font-semibold text-ink">{u.name}</span>
                        <span className="tabular-nums text-ink-3">{Math.round(u.progress * 100)}%</span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-xs bg-line" role="progressbar" aria-valuenow={Math.round(u.progress * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={`Uploading ${u.name}`}>
                        <div className="h-full bg-ink-2 transition-[width] duration-200" style={{ width: `${u.progress * 100}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              ) : null}
            </Panel>

            <Panel title="Print options">
              {pricing.isError ? <ErrorNote text={errorMessage(pricing.error, "Unable to load print prices.")} onRetry={() => pricing.refetch()} /> : null}
              <div className="grid gap-4 sm:grid-cols-2">
                <Chips
                  name="colour"
                  label="Colour"
                  value={colourMode}
                  onChange={setColour}
                  options={(["bw", "colour"] as const).map((c) => {
                    const r = rateFor(c);
                    return { value: c, label: c === "bw" ? "Black and white" : "Colour", hint: r && r.ratePaise > 0 ? `₹${r.rate} per page` : undefined };
                  })}
                />
                <Chips
                  name="side"
                  label="Sides"
                  value={printSide}
                  onChange={setSide}
                  options={[
                    { value: "single", label: "Single sided" },
                    { value: "double", label: "Double sided" },
                  ]}
                />
                <Select label="Paper size" name="paper" value={paperSize} onChange={(e) => setPaper(e.target.value as PrintPaperSize)}>
                  {paperOptions.map((p) => (
                    <option key={p} value={p}>
                      {PRINT_PAPER_LABELS[p]}
                    </option>
                  ))}
                </Select>
                <Select label="Binding" name="binding" value={bindingType} onChange={(e) => setBinding(e.target.value as PrintBinding)}>
                  {(["none", "staple", "spiral", "soft_cover"] as PrintBinding[])
                    .filter((b) => b === "none" || !pricing.data || bindingCharge(b))
                    .map((b) => {
                      const c = bindingCharge(b);
                      return (
                        <option key={b} value={b}>
                          {PRINT_BINDING_LABELS[b]}
                          {c && c.chargePaise > 0 ? ` (₹${c.charge} per copy)` : ""}
                        </option>
                      );
                    })}
                </Select>
                <div>
                  <span className="mb-1 block text-[13px] font-semibold text-ink-2" id="copies-label">
                    Copies
                  </span>
                  <div className="inline-flex h-11 items-center rounded-md border border-line-strong bg-surface" role="group" aria-labelledby="copies-label">
                    <button type="button" className="grid h-full w-11 place-items-center text-ink-2 disabled:text-ink-4" onClick={() => setCopies((c) => Math.max(1, c - 1))} disabled={copies <= 1} aria-label="Fewer copies">
                      <Icon name="minus" size={16} />
                    </button>
                    <span className="min-w-[3ch] text-center text-[15px] font-bold tabular-nums" aria-live="polite">
                      {copies}
                    </span>
                    <button type="button" className="grid h-full w-11 place-items-center text-ink-2 disabled:text-ink-4" onClick={() => setCopies((c) => Math.min(limits.maxCopies, c + 1))} disabled={copies >= limits.maxCopies} aria-label="More copies">
                      <Icon name="plus" size={16} />
                    </button>
                  </div>
                </div>
                <Chips
                  name="orientation"
                  label="Orientation"
                  value={landscape ? "landscape" : "portrait"}
                  onChange={(v) => setLandscape(v === "landscape")}
                  options={[
                    { value: "portrait", label: "Portrait" },
                    { value: "landscape", label: "Landscape" },
                  ]}
                />
              </div>
              <div className="mt-4">
                <Textarea label="Instructions for the shop" optional name="instructions" maxLength={450} value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder="For example: print pages 1 to 20 only" className="min-h-[72px]" />
              </div>
            </Panel>
          </>
        )}

        <HowItWorks startingRate={startingRate} />
      </div>

      <aside className="lg:col-span-4">
        <div className="space-y-4 lg:sticky lg:top-[120px]">
          <PriceBox
            hasDocs={docs.length > 0}
            quote={q}
            quoting={quoting}
            quoteError={quote.isError ? errorMessage(quote.error, "Unable to price this print order.") : null}
            belowMinimum={belowMinimum}
            minOrder={pricing.data?.minOrder}
            note={pricing.data?.note}
          />
          {signedIn && docs.length > 0 && available !== false ? (
            <PrintCheckout items={items} canPay={!!q && !quoting && !belowMinimum && available === true} totalPaise={q?.totalPaise ?? 0} onPlaced={() => setDocs([])} />
          ) : null}
        </div>
      </aside>
    </div>
  );
}

function PriceBox({ hasDocs, quote, quoting, quoteError, belowMinimum, minOrder, note }: { hasDocs: boolean; quote?: import("../types").PrintQuote; quoting: boolean; quoteError: string | null; belowMinimum: boolean; minOrder?: string; note?: string }) {
  return (
    <Panel title="Price">
      {!hasDocs ? (
        <p className="text-sm text-ink-3">Upload a document to see the price.</p>
      ) : quoteError ? (
        <ErrorNote text={quoteError} />
      ) : !quote ? (
        <div className="space-y-2" aria-hidden>
          <div className="skeleton h-4 w-full" />
          <div className="skeleton h-4 w-2/3" />
          <div className="skeleton h-6 w-1/2" />
        </div>
      ) : (
        <dl className={cn("space-y-1.5 text-[14px] transition-opacity", quoting && "opacity-60")} aria-busy={quoting || undefined}>
          {quote.subtotalPaise && quote.discountPaise ? (
            <>
              <Row k="Print charges" v={rupeesFromPaise(quote.subtotalPaise)} />
              <Row k={quote.discountLabel || "Print discount"} v={`-${rupeesFromPaise(quote.discountPaise)}`} ok />
            </>
          ) : null}
          <Row k="Amount" v={rupeesFromPaise(quote.amountPaise)} />
          <Row k={`GST (${quote.gstPercent}%)`} v={rupeesFromPaise(quote.gstPaise)} />
          <div className="flex items-baseline justify-between border-t border-line pt-2">
            <dt className="font-bold text-ink">Total</dt>
            <dd className="text-[20px] font-bold tabular-nums text-ink">{rupeesFromPaise(quote.totalPaise)}</dd>
          </div>
          {quote.delivery?.label ? <p className="pt-1 text-[13px] font-semibold text-ok">{quote.delivery.label}</p> : null}
        </dl>
      )}
      {belowMinimum && minOrder ? <p className="mt-3 text-[13px] font-semibold text-warn">The minimum print order is ₹{minOrder}. Add pages or copies to continue.</p> : null}
      {note ? <p className="mt-3 text-[12px] text-ink-3">{note}</p> : null}
    </Panel>
  );
}

function Row({ k, v, ok }: { k: string; v: string; ok?: boolean }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-ink-3">{k}</dt>
      <dd className={cn("tabular-nums", ok ? "font-semibold text-ok" : "text-ink")}>{v}</dd>
    </div>
  );
}

function PrintCheckout({ items, canPay, totalPaise, onPlaced }: { items: PrintItemInput[]; canPay: boolean; totalPaise: number; onPlaced: () => void }) {
  const router = useRouter();
  const user = useAuth((s) => s.user);
  const addresses = useQuery({ queryKey: ["addresses"], queryFn: accountApi.addresses });
  const wallet = useQuery({ queryKey: ["wallet-balance"], queryFn: accountApi.walletBalance });
  const [addressId, setAddressId] = useState<number | null>(null);
  const [method, setMethod] = useState<"razorpay" | "wallet" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const keyRef = useRef<string | null>(null);

  const list = addresses.data ?? [];
  const chosen = addressId ?? list.find((a) => a.isDefault)?.id ?? null;
  const walletEnough = (wallet.data ?? 0) * 100 >= totalPaise && totalPaise > 0;

  const place = async () => {
    setError(null);
    const addr = list.find((a) => a.id === chosen);
    if (!addr) return setError("Choose a saved delivery address.");
    if (!method) return setError("Choose how you want to pay.");
    setBusy(true);
    try {
      // BE-13: say so before opening a payment when printing does not deliver there.
      const s = await deliveryApi.check(addr.pincode).catch(() => null);
      if (s && !isPrintAvailable(s)) throw new Error("Printing is not delivered to this address yet. Please choose another delivery address.");
      keyRef.current ??= printApi.newKey();
      const placed = await printApi.place({ deliveryAddressId: addr.id, paymentMethod: method, items }, keyRef.current);
      keyRef.current = null;
      if (placed.paid || !placed.payment) {
        onPlaced();
        router.push(`/print/orders?placed=${placed.order.id}`);
        return;
      }
      const intent = assertIntent(placed.payment, "print payment");
      const r = await openRazorpay(intent, { description: `Print order ${placed.order.printOrderNumber}`, prefill: { name: user?.name ?? null, email: user?.email ?? null, contact: user?.phone ?? null } });
      if (r.status === "success") {
        const v = await printApi.verify(r.response).catch(() => null);
        onPlaced();
        if (v && !v.confirmed && v.message) toast.info(v.message);
        router.push(`/print/orders?placed=${placed.order.id}`);
      } else if (r.status === "dismissed") {
        setError(takeLastFailure() ?? "Payment was not completed. Your print order is saved under My print orders; you can place it again here.");
      } else {
        setError(r.message);
      }
    } catch (e) {
      setError(errorMessage(e, "Unable to place the print order."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel title="Deliver and pay">
      {addresses.isLoading ? (
        <div className="skeleton h-11 w-full" />
      ) : list.length === 0 ? (
        <InfoNote>
          Add a delivery address first.{" "}
          <Link href="/account/addresses" className="font-bold underline underline-offset-2">
            Add address
          </Link>
        </InfoNote>
      ) : (
        <fieldset className="space-y-2">
          <legend className="mb-1.5 text-[13px] font-semibold text-ink-2">Delivery address</legend>
          {list.map((a) => (
            <label key={a.id} className={cn("flex cursor-pointer gap-2.5 rounded-md border p-2.5 text-[13px]", chosen === a.id ? "border-ink bg-yellow-ground" : "border-line hover:border-line-strong")}>
              <input type="radio" name="print-address" className="mt-0.5 accent-[var(--color-ink)]" checked={chosen === a.id} onChange={() => setAddressId(a.id)} />
              <span>
                <span className="font-bold text-ink">{a.label || [a.firstName, a.lastName].filter(Boolean).join(" ")}</span>
                <span className="block text-ink-3">
                  {[a.addressLine1, a.addressLine2, a.city].filter(Boolean).join(", ")} {a.pincode}
                </span>
              </span>
            </label>
          ))}
        </fieldset>
      )}

      <fieldset className="mt-4 space-y-2">
        <legend className="mb-1.5 text-[13px] font-semibold text-ink-2">Payment</legend>
        <label className={cn("flex cursor-pointer items-center gap-2.5 rounded-md border p-2.5 text-[13px]", method === "razorpay" ? "border-ink bg-yellow-ground" : "border-line hover:border-line-strong")}>
          <input type="radio" name="print-pay" className="accent-[var(--color-ink)]" checked={method === "razorpay"} onChange={() => setMethod("razorpay")} />
          <span className="font-semibold text-ink">Pay online (UPI, card, netbanking)</span>
        </label>
        <label className={cn("flex items-center gap-2.5 rounded-md border p-2.5 text-[13px]", !walletEnough ? "cursor-not-allowed opacity-60" : "cursor-pointer", method === "wallet" ? "border-ink bg-yellow-ground" : "border-line hover:border-line-strong")}>
          <input type="radio" name="print-pay" className="accent-[var(--color-ink)]" checked={method === "wallet"} disabled={!walletEnough} onChange={() => setMethod("wallet")} />
          <span>
            <span className="font-semibold text-ink">Kitabwalah Wallet</span>
            <span className="block text-ink-3">{wallet.isLoading ? "Checking balance..." : `Balance ₹${(wallet.data ?? 0).toFixed(2)}${walletEnough ? "" : ", not enough for this order"}`}</span>
          </span>
        </label>
      </fieldset>

      {error ? <p className="mt-3 text-[13px] text-bad" role="alert">{error}</p> : null}
      <Button size="lg" className="mt-4 w-full" onClick={place} loading={busy} disabled={!canPay || busy || list.length === 0}>
        Place print order
      </Button>
      <p className="mt-2 text-center text-[12px] text-ink-3">Cash on delivery is not available for printing.</p>
    </Panel>
  );
}

function HowItWorks({ startingRate }: { startingRate: string | null }) {
  return (
    <Panel title="How printing works">
      <ol className="space-y-3 text-[14px] text-ink-2">
        {[
          ["Upload", "PDF or Word (DOCX) files up to 50 MB. Your documents are used only for printing and are not shared with anyone outside the printing process."],
          ["Choose options", `Colour or black and white, paper size, sides, binding and copies.${startingRate ? ` Prints start at ₹${startingRate} per page.` : ""}`],
          ["Pay and track", "Pay online or with your wallet. We print and deliver to your address; track it under My print orders."],
        ].map(([t, d], i) => (
          <li key={t} className="flex gap-3">
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-sm bg-yellow-ground text-[12px] font-bold text-ink">{i + 1}</span>
            <span>
              <span className="font-bold text-ink">{t}.</span> {d}
            </span>
          </li>
        ))}
      </ol>
      <div className="mt-4 flex flex-wrap gap-2">
        <ButtonLink href="/print/orders" variant="secondary" size="sm">
          My print orders
        </ButtonLink>
        <ButtonLink href="/support" variant="ghost" size="sm">
          Questions? Get help
        </ButtonLink>
      </div>
    </Panel>
  );
}
