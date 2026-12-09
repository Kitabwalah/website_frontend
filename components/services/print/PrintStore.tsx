"use client";
import { asset } from "@/lib/assets";
/**
 * Print store, same flow as the app's PrintStoreScreen + SelectPaymentMethod
 * (PRINT context): check the pincode (printEnabled), upload PDF/DOCX
 * (POST /print/documents), pick options, price with POST /print/quote
 * (GST-inclusive, never recomputed here; with a saved address it includes the
 * per-pincode delivery charge), then place POST /print/orders with a saved
 * address and wallet or Razorpay. Print orders are separate from the product
 * cart, exactly as in the app.
 *
 * No silent defaults (owner rule): every print option starts unset and the
 * price waits until each one is chosen.
 */
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useQuery } from "@tanstack/react-query";
import { errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useLocation } from "@/lib/location";
import { assertIntent, openRazorpay, takeLastFailure } from "@/lib/payments";
import { cn } from "@/lib/format";
import { Icon } from "@/components/ui/Icon";
import { toast } from "@/components/ui/Toast";
import { accountApi, deliveryApi, isPrintAvailable, printApi } from "../api";
import { AnimatedNumber, ErrorNote, Group, OptionCards, Row, Segmented, Stepper, Textarea, primaryCta, rupeesFromPaise, useSignedIn } from "../ui";
import { Reveal, ScanIllustration, SuccessTick, useScrollVar } from "../motion";
import { bar, capsule, e2up, r12, r16, r20 } from "../shape";
import m from "../motion.module.css";
import {
  PRINT_BINDING_LABELS,
  PRINT_DOCX,
  PRINT_MAX_BYTES,
  PRINT_PAPER_LABELS,
  PRINT_PDF,
  type Address,
  type PrintBinding,
  type PrintColourMode,
  type PrintItemInput,
  type PrintPaperSize,
  type PrintQuote,
  type PrintSide,
} from "../types";
import { PrintFaq } from "./PrintFaq";

interface Doc {
  documentId: number;
  name: string;
  sizeBytes: number;
  pages: number;
  serverPages: number | null;
  fresh: boolean;
}
interface Uploading {
  key: string;
  name: string;
  sizeBytes: number;
  progress: number;
  abort: AbortController;
}
type Orientation = "portrait" | "landscape";

const formatBytes = (b: number) => (b >= 1024 * 1024 ? `${(b / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

function mimeOf(f: File): string | null {
  if (f.type === PRINT_PDF || f.type === PRINT_DOCX) return f.type;
  const n = f.name.toLowerCase();
  if (n.endsWith(".pdf")) return PRINT_PDF;
  if (n.endsWith(".docx")) return PRINT_DOCX;
  return null;
}

export function PrintStore() {
  const router = useRouter();
  const { ready, signedIn } = useSignedIn();
  const user = useAuth((s) => s.user);
  const userId = user?.id;
  const openLogin = useAuth((s) => s.openLogin);
  const locPin = useLocation((s) => s.pincode);
  const [pinInput, setPinInput] = useState("");
  const [pin, setPin] = useState<string | null>(null);
  const [editPin, setEditPin] = useState(false);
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

  // Options: all unset until the customer chooses (no silent defaults).
  const [colour, setColour] = useState<PrintColourMode | null>(null);
  const [paper, setPaper] = useState<PrintPaperSize | null>(null);
  const [side, setSide] = useState<PrintSide | null>(null);
  const [binding, setBinding] = useState<PrintBinding | null>(null);
  const [orientation, setOrientation] = useState<Orientation | null>(null);
  const [copies, setCopies] = useState(1);
  const [instructions, setInstructions] = useState("");

  const [docs, setDocs] = useState<Doc[]>([]);
  const [uploading, setUploading] = useState<Uploading[]>([]);
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  // Delivery and payment, chosen explicitly.
  const addresses = useQuery({ queryKey: ["addresses"], queryFn: accountApi.addresses, enabled: signedIn });
  const wallet = useQuery({ queryKey: ["wallet-balance"], queryFn: accountApi.walletBalance, enabled: signedIn });
  const [addressId, setAddressId] = useState<number | null>(null);
  const [method, setMethod] = useState<"razorpay" | "wallet" | null>(null);
  const [placing, setPlacing] = useState(false);
  const [placeError, setPlaceError] = useState<string | null>(null);
  const keyRef = useRef<string | null>(null);

  // A different account signed in: the uploads belong to the previous one.
  const prevUser = useRef(userId);
  useEffect(() => {
    if (prevUser.current === userId) return;
    prevUser.current = userId;
    setDocs([]);
    setAddressId(null);
    setMethod(null);
  }, [userId]);

  const rates = useMemo(() => (pricing.data?.rates ?? []).filter((r) => r.ratePaise > 0), [pricing.data]);
  const paperOptions = useMemo(() => {
    const sizes = new Set(rates.map((r) => r.paperSize));
    return (Object.keys(PRINT_PAPER_LABELS) as PrintPaperSize[]).filter((p) => sizes.has(p));
  }, [rates]);
  const bindingOptions = useMemo(() => (pricing.data?.binding ?? []).filter((b) => b.binding === "none" || b.chargePaise >= 0), [pricing.data]);
  const colourSub = (c: PrintColourMode) => {
    const exact = paper && side ? rates.find((r) => r.colourMode === c && r.paperSize === paper && r.side === side) : null;
    if (exact) return `₹${exact.rate} per page`;
    const list = rates.filter((r) => r.colourMode === c);
    if (!list.length) return undefined;
    return `From ₹${list.reduce((a, r) => (r.ratePaise < a.ratePaise ? r : a)).rate} per page`;
  };
  const startingRate = useMemo(() => {
    const live = rates.filter((r) => r.side === "single");
    return live.length ? live.reduce((a, r) => (r.ratePaise < a.ratePaise ? r : a)).rate : null;
  }, [rates]);

  const upload = async (files: File[]) => {
    if (!signedIn) return openLogin("Log in to upload documents for printing.");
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
        const abort = new AbortController();
        setUploading((u) => [...u, { key, name: f.name, sizeBytes: f.size, progress: 0, abort }]);
        try {
          const d = await printApi.upload(f, (p) => setUploading((u) => u.map((x) => (x.key === key ? { ...x, progress: p } : x))), abort.signal);
          const docId = d.id;
          setDocs((cur) => [...cur, { documentId: docId, name: d.originalFilename || f.name, sizeBytes: d.sizeBytes ?? f.size, pages: Math.max(1, Math.min(limits.maxPages, d.pageCount || 1)), serverPages: d.pageCount ?? null, fresh: true }]);
          setTimeout(() => setDocs((cur) => cur.map((x) => (x.documentId === docId ? { ...x, fresh: false } : x))), 1900);
        } catch (e) {
          if ((e as { name?: string }).name !== "AbortError") setUploadErrors((x) => [...x, `${f.name}: ${errorMessage(e, "upload failed")}`]);
        } finally {
          setUploading((u) => u.filter((x) => x.key !== key));
        }
      }),
    );
  };

  const missing = [!colour && "colour", !paper && "paper size", !side && "sides", !binding && "binding", !orientation && "orientation"].filter(Boolean) as string[];
  const items: PrintItemInput[] = useMemo(() => {
    if (!colour || !paper || !side || !binding || !orientation) return [];
    const extra = [orientation === "landscape" ? "Orientation: landscape" : "Orientation: portrait", instructions.trim()].filter(Boolean).join(". ");
    return docs.map((d) => ({ documentId: d.documentId, pages: d.pages, copies, colourMode: colour, paperSize: paper, side, binding, instructions: extra.slice(0, 500) }));
  }, [docs, copies, colour, paper, side, binding, orientation, instructions]);

  const addressList = addresses.data ?? [];
  const chosenAddress = addressList.find((a) => a.id === addressId) ?? null;

  // Live price, debounced like the app (400ms). With an address the quote includes delivery.
  const quoteKey = useMemo(() => ({ items, addressId: chosenAddress?.id ?? null }), [items, chosenAddress?.id]);
  const [debounced, setDebounced] = useState(quoteKey);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(quoteKey), 400);
    return () => clearTimeout(t);
  }, [quoteKey]);
  const quote = useQuery({
    queryKey: ["print-quote", debounced],
    queryFn: () => printApi.quote(debounced.items, debounced.addressId),
    enabled: signedIn && debounced.items.length > 0,
    retry: false,
    placeholderData: (prev) => prev,
  });
  const quoting = quoteKey !== debounced || quote.isFetching;
  const q = items.length ? quote.data : undefined;
  const belowMinimum = !!q && !!pricing.data && (q.subtotalPaise ?? q.totalPaise) < pricing.data.minOrderPaise;
  const totalPages = docs.reduce((s, d) => s + d.pages, 0) * copies;
  const walletEnough = (wallet.data ?? 0) * 100 >= (q?.totalPaise ?? 0) && (q?.totalPaise ?? 0) > 0;

  const blocker = !signedIn
    ? "Log in to place a print order."
    : !docs.length
      ? "Upload a file to see your price."
      : missing.length
        ? `Choose ${missing.join(", ")}.`
        : available === false
          ? "Printing does not deliver to this pincode yet."
          : !chosenAddress
            ? "Choose a delivery address."
            : !method
              ? "Choose how you want to pay."
              : belowMinimum && pricing.data
                ? `The minimum print order is ₹${pricing.data.minOrder}.`
                : !q || quoting
                  ? "Updating your price."
                  : null;

  const place = async () => {
    setPlaceError(null);
    if (blocker || !chosenAddress || !method) return;
    setPlacing(true);
    try {
      // BE-13: say so before opening a payment when printing does not deliver there.
      const s = await deliveryApi.check(chosenAddress.pincode).catch(() => null);
      if (s && !isPrintAvailable(s)) throw new Error("Printing is not delivered to this address yet. Please choose another delivery address.");
      keyRef.current ??= printApi.newKey();
      const placed = await printApi.place({ deliveryAddressId: chosenAddress.id, paymentMethod: method, items }, keyRef.current);
      keyRef.current = null;
      if (placed.paid || !placed.payment) {
        setDocs([]);
        router.push(`/print/orders?placed=${placed.order.id}`);
        return;
      }
      const intent = assertIntent(placed.payment, "print payment");
      const r = await openRazorpay(intent, { description: `Print order ${placed.order.printOrderNumber}`, prefill: { name: user?.name ?? null, email: user?.email ?? null, contact: user?.phone ?? null } });
      if (r.status === "success") {
        const v = await printApi.verify(r.response).catch(() => null);
        setDocs([]);
        if (v && !v.confirmed && v.message) toast.info(v.message);
        router.push(`/print/orders?placed=${placed.order.id}`);
      } else if (r.status === "dismissed") {
        setPlaceError(takeLastFailure() ?? "Payment was not completed. Your print order is saved under My print orders; you can place it again here.");
      } else {
        setPlaceError(r.message);
      }
    } catch (e) {
      setPlaceError(errorMessage(e, "Unable to place the print order."));
    } finally {
      setPlacing(false);
    }
  };

  const hasFiles = docs.length > 0;
  const optionsOn = signedIn && hasFiles;

  return (
    <div className={m.vars}>
      <PrintHero startingRate={startingRate} />

      <div className="relative mx-auto -mt-20 w-full max-w-[var(--container-site)] px-4 md:-mt-24 md:px-6 xl:px-8">
        <div className="grid items-start gap-4 lg:grid-cols-12 lg:gap-6">
          <div className="space-y-4 lg:col-span-7">
            {/* a. Upload */}
            <section className={cn(r20, "relative bg-surface p-4 sm:p-6", m.rise)} style={{ ["--d" as string]: "40ms" } as CSSProperties} aria-labelledby="print-upload">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 id="print-upload" className="text-[20px] font-semibold leading-[25px] text-ink">
                  Your documents
                </h2>
                {docs.length ? <span className="text-[13px] tabular-nums text-ink-3">{docs.length} of {limits.maxItems}</span> : null}
              </div>
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  if (!dragOver) setDragOver(true);
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragOver(false);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  void upload(Array.from(e.dataTransfer.files));
                }}
                className={cn(
                  r12,
                  "relative flex flex-col items-center overflow-hidden px-5 text-center transition-[background-color,border-color] duration-200",
                  hasFiles || uploading.length ? "min-h-[132px] py-5 sm:flex-row sm:text-left" : "min-h-[200px] py-7 sm:min-h-[232px]",
                  dragOver ? "border-2 border-solid border-print bg-[#dce7ff]" : "border-[1.5px] border-dashed border-[#9db8f5] bg-print-tint",
                )}
              >
                <span className={cn("relative block shrink-0 transition-transform duration-300", dragOver ? "-translate-y-1.5" : "")} style={{ transitionTimingFunction: "var(--spring-snappy)" }}>
                  <Image src={asset("/illustrations/print/print-van.webp")} alt="" width={669} height={646} className={cn(hasFiles || uploading.length ? "h-20 w-auto" : "h-28 w-auto sm:h-32", m.driveIn)} priority />
                </span>
                <div className={cn("min-w-0", hasFiles || uploading.length ? "mt-2 sm:ml-5 sm:mt-0 sm:flex-1" : "mt-3")}>
                  {!ready ? (
                    <div className="skeleton mx-auto h-5 w-40" />
                  ) : !signedIn ? (
                    <>
                      <p className="flex items-center justify-center gap-1.5 text-[20px] font-semibold text-print-deep sm:justify-start">
                        <Icon name="shield" size={20} /> Log in to upload
                      </p>
                      <p className="mt-1 text-[15px] text-ink-2">Uploads and prices are tied to your Kitabwalah account, the same one you use in the app.</p>
                      <button type="button" onClick={() => openLogin("Log in to upload documents for printing.")} className={primaryCta("mt-4 h-11 px-6 text-[16px] shadow-none")}>
                        Log in
                      </button>
                    </>
                  ) : (
                    <>
                      <p className="text-[20px] font-semibold leading-[25px] text-print-deep">{dragOver ? "Drop to upload" : hasFiles ? "Add more files" : "Upload your file"}</p>
                      <p className="mt-1 text-[15px] text-ink-2">PDF or Word (DOCX), up to 50 MB each. Drag files here or choose them.</p>
                      <button type="button" onClick={() => fileRef.current?.click()} disabled={docs.length + uploading.length >= limits.maxItems || available === false} className={primaryCta("mt-4 h-11 px-6 text-[16px] shadow-none")}>
                        <Icon name="upload" size={18} /> Choose files
                      </button>
                    </>
                  )}
                </div>
                <input
                  ref={fileRef}
                  type="file"
                  className="sr-only"
                  tabIndex={-1}
                  multiple
                  accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  onChange={(e) => {
                    void upload(Array.from(e.target.files ?? []));
                    e.target.value = "";
                  }}
                />
              </div>

              {uploadErrors.length ? (
                <ul className={cn(r12, "mt-3 space-y-1 bg-bad-ground px-4 py-3 text-[14px] text-bad")} role="alert">
                  {uploadErrors.map((e) => (
                    <li key={e}>{e}</li>
                  ))}
                </ul>
              ) : null}

              {uploading.length || docs.length ? (
                <ul className="mt-3 space-y-2.5" aria-live="polite">
                  {uploading.map((u) => (
                    <UploadRow key={u.key} u={u} />
                  ))}
                  {docs.map((d, i) => (
                    <li key={d.documentId} className={cn(r16, "flex flex-wrap items-center gap-3 border border-line p-3 sm:flex-nowrap", m.rise)} style={{ ["--i" as string]: i } as CSSProperties}>
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-sm bg-print-tint text-print">
                        {d.fresh ? <SuccessTick size={34} /> : <Icon name="doc" size={22} />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[15px] font-semibold text-ink">{d.name}</p>
                        <p className={cn("text-[13px]", d.serverPages ? "text-ink-3" : "font-semibold text-warn")}>
                          {formatBytes(d.sizeBytes)}
                          {d.serverPages ? `, ${d.serverPages} ${d.serverPages === 1 ? "page" : "pages"} found` : ", set the page count"}
                        </p>
                      </div>
                      <Stepper
                        label="Pages"
                        value={d.pages}
                        max={limits.maxPages}
                        onChange={(n) => setDocs((cur) => cur.map((x) => (x.documentId === d.documentId ? { ...x, pages: n } : x)))}
                        unit={(n) => `${n} ${n === 1 ? "page" : "pages"}`}
                      />
                      <button
                        type="button"
                        onClick={() => setDocs((cur) => cur.filter((x) => x.documentId !== d.documentId))}
                        className="grid h-11 w-11 shrink-0 place-items-center rounded-sm text-ink-3 transition-[color,background-color,transform] hover:bg-bad-ground hover:text-bad active:scale-[.88]"
                        aria-label={`Remove ${d.name}`}
                      >
                        <Icon name="trash" size={18} />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>

            {/* b. Options */}
            <section className={cn(r20, "bg-surface p-4 transition-opacity duration-300 sm:p-6", m.rise, !optionsOn && "opacity-60")} style={{ ["--d" as string]: "80ms" } as CSSProperties} aria-labelledby="print-options" aria-disabled={!optionsOn || undefined}>
              <div className="mb-5 flex items-start justify-between gap-3">
                <div>
                  <h2 id="print-options" className="text-[20px] font-semibold leading-[25px] text-ink">
                    Print options
                  </h2>
                  <p className="mt-1 text-[14px] text-ink-3">{optionsOn ? (missing.length ? `Still to choose: ${missing.join(", ")}.` : "All set. Your price is on the right.") : "Upload a file to choose options."}</p>
                </div>
              </div>
              {pricing.isError ? <ErrorNote text={errorMessage(pricing.error, "Unable to load print prices.")} onRetry={() => pricing.refetch()} /> : null}
              <fieldset disabled={!optionsOn} className="space-y-6">
                <Segmented
                  name="colour"
                  label="Colour"
                  value={colour}
                  onChange={setColour}
                  options={(["bw", "colour"] as const).map((c) => ({ value: c, label: c === "bw" ? "Black and white" : "Colour", sub: colourSub(c) }))}
                />
                {paperOptions.length ? (
                  <Segmented name="paper" label="Paper size" value={paper} onChange={setPaper} options={paperOptions.map((p) => ({ value: p, label: PRINT_PAPER_LABELS[p] }))} size="lg" />
                ) : null}
                <Segmented
                  name="side"
                  label="Sides"
                  value={side}
                  onChange={setSide}
                  size="lg"
                  options={[
                    { value: "single", label: "Single side" },
                    { value: "double", label: "Both sides" },
                  ]}
                />
                {bindingOptions.length ? (
                  <OptionCards
                    name="binding"
                    label="Binding"
                    value={binding}
                    onChange={setBinding}
                    cols="grid-cols-2"
                    options={bindingOptions.map((b) => ({
                      value: b.binding,
                      label: PRINT_BINDING_LABELS[b.binding],
                      sub: b.chargePaise > 0 ? `+ ₹${b.charge} per copy` : b.binding === "none" ? "Loose sheets" : "No extra charge",
                      icon: b.binding === "none" ? "doc" : "book",
                    }))}
                  />
                ) : null}
                <Segmented
                  name="orientation"
                  label="Orientation"
                  value={orientation}
                  onChange={setOrientation}
                  size="lg"
                  options={[
                    { value: "portrait", label: "Portrait" },
                    { value: "landscape", label: "Landscape" },
                  ]}
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-[15px] font-semibold text-ink">Copies</p>
                    <p className="text-[13px] text-ink-3">Up to {limits.maxCopies}</p>
                  </div>
                  <Stepper label="Copies" value={copies} max={limits.maxCopies} onChange={setCopies} />
                </div>
                <Textarea label="Instructions for the shop" optional name="instructions" maxLength={400} counter value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder="For example: print pages 4 to 20 only" className="min-h-[88px]" />
              </fieldset>
            </section>

            {/* c. Delivery and payment */}
            <section className={cn(r20, "bg-surface p-4 sm:p-6")} aria-labelledby="print-deliver">
              <h2 id="print-deliver" className="text-[20px] font-semibold leading-[25px] text-ink">
                Delivery and payment
              </h2>
              <Availability
                pin={effectivePin}
                status={svc.isLoading ? "checking" : svc.isError ? "error" : available === true ? "ok" : available === false ? "no" : "none"}
                errorText={svc.isError ? errorMessage(svc.error, "Could not check this pincode.") : null}
                onRetry={() => svc.refetch()}
                editing={editPin || !effectivePin}
                onEdit={() => setEditPin(true)}
                pinInput={pinInput}
                setPinInput={setPinInput}
                onSubmit={() => {
                  if (/^\d{6}$/.test(pinInput)) {
                    setPin(pinInput);
                    setEditPin(false);
                  }
                }}
              />
              {signedIn && available !== false ? (
                <div className="mt-6 space-y-6">
                  <AddressChoice list={addressList} loading={addresses.isLoading} value={addressId} onChange={setAddressId} />
                  <OptionCards
                    name="pay"
                    label="Pay with"
                    tone="print"
                    cols="grid-cols-1 sm:grid-cols-2"
                    value={method}
                    onChange={setMethod}
                    options={[
                      { value: "razorpay", label: "UPI, card or netbanking", sub: "Secure payment by Razorpay", icon: "phone" },
                      {
                        value: "wallet",
                        label: "Kitabwalah Wallet",
                        sub: wallet.isLoading ? "Checking balance" : `Balance ₹${(wallet.data ?? 0).toFixed(2)}${q && !walletEnough ? ", not enough" : ""}`,
                        icon: "wallet",
                        disabled: !!q && !walletEnough,
                      },
                    ]}
                  />
                  <p className="text-[13px] text-ink-3">Cash on delivery is not available for printing.</p>
                </div>
              ) : null}
            </section>

          </div>

          {/* slop-ok[bento]: row-span keeps the sticky price summary beside both left blocks, not a tile grid */}
          <aside className={cn("lg:sticky lg:top-[132px] lg:col-span-5 lg:row-span-2 lg:self-start", m.rise)} style={{ ["--d" as string]: "120ms" } as CSSProperties} id="print-summary">
            <Summary
              hasFiles={hasFiles}
              quote={q}
              quoting={quoting}
              quoteError={quote.isError && items.length ? errorMessage(quote.error, "Unable to price this print order.") : null}
              onRetry={() => quote.refetch()}
              totalPages={totalPages}
              docsCount={docs.length}
              copies={copies}
              addressChosen={!!chosenAddress}
              blocker={blocker}
              placing={placing}
              placeError={placeError}
              onPlace={place}
              note={pricing.data?.note}
              signedIn={signedIn}
            />
          </aside>
          <div className="lg:col-span-7">
            {/* d. How it works */}
            <Reveal>
              <Group title="How printing works">
                <Row icon="upload" tone="print" title="Upload" sub="PDF or Word (DOCX) files up to 50 MB. Your documents are used only for printing and are not shared outside the printing process." />
                <Row icon="filter" tone="print" title="Choose options" sub={`Colour or black and white, paper size, sides, binding and copies.${startingRate ? ` Prints start at ₹${startingRate} per page.` : ""}`} />
                <Row icon="truck" tone="print" title="Pay and track" sub="Pay online or with your wallet. We print and deliver to your address; follow it under My print orders." href="/print/orders" last />
              </Group>
            </Reveal>
          </div>
        </div>

        <PrintFaq startingRate={startingRate} />
      </div>

      {/* Mobile sticky bar (§10.20): appears once there is a price. */}
      {q && hasFiles ? (
        <div className={cn(bar, e2up, m.barUp, "fixed inset-x-0 bottom-[calc(60px+env(safe-area-inset-bottom))] z-30 border-t border-[rgba(15,23,42,.08)] px-4 py-3 md:bottom-0 lg:hidden")}>
          <div className="mx-auto flex max-w-[640px] items-center gap-3">
            <a href="#print-summary" className="min-w-0 flex-1">
              <span className="block text-[18px] font-bold leading-6 text-ink">
                <AnimatedNumber value={q.totalPaise} format={rupeesFromPaise} pop />
              </span>
              <span className="block truncate text-[13px] text-ink-3">
                {totalPages} {totalPages === 1 ? "page" : "pages"}, see breakdown
              </span>
            </a>
            <button type="button" onClick={place} disabled={!!blocker || placing} className={primaryCta("h-12 min-w-[160px] px-5 text-[16px]")} aria-busy={placing || undefined}>
              {placing ? <Spinner /> : null}
              Place order
            </button>
          </div>
          {blocker ? <p className="mx-auto mt-1.5 max-w-[640px] text-[12px] text-ink-3">{blocker}</p> : null}
        </div>
      ) : null}
      {q && hasFiles ? <div className="h-28 lg:hidden" aria-hidden /> : null}
    </div>
  );
}

/* ---------------- Hero ---------------- */

/** Print-blue band with the paper stack that fans out as the page scrolls (§11.4 authored moment). */
function PrintHero({ startingRate }: { startingRate: string | null }) {
  const ref = useScrollVar<HTMLDivElement>(320);
  const sheets = [
    { rot: -6, y: -24, x: -26, i: 0 },
    { rot: 0, y: -12, x: 0, i: 1 },
    { rot: 6, y: 0, x: 26, i: 2 },
  ];
  return (
    <section className="relative overflow-hidden bg-print-tint">
      <div className="mx-auto grid w-full max-w-[var(--container-site)] items-center gap-4 px-4 pb-28 pt-6 md:grid-cols-[minmax(0,1fr)_auto] md:gap-8 md:px-6 md:pb-36 md:pt-12 xl:px-8">
        <div className="min-w-0">
          <h1 className={cn("text-[34px] font-bold leading-[40px] tracking-[-0.012em] text-print-deep md:text-[48px] md:leading-[52px]", m.rise)}>Print documents</h1>
          <p className={cn("mt-3 max-w-[46ch] text-[16px] leading-6 text-ink-2 md:text-[17px] md:leading-[26px]", m.rise)} style={{ ["--d" as string]: "40ms" } as CSSProperties}>
            Upload your notes, assignments or project files. We print them and deliver to your door.
          </p>
          <div className={cn("mt-5 flex flex-wrap items-center gap-2", m.rise)} style={{ ["--d" as string]: "80ms" } as CSSProperties}>
            <span className={cn(capsule, "inline-flex h-8 items-center gap-1.5 bg-surface px-3 text-[13px] font-semibold text-print-deep")}>
              <Icon name="doc" size={16} className="text-print" /> PDF and DOCX, up to 50 MB
            </span>
            {startingRate ? (
              <span className={cn(capsule, "inline-flex h-8 items-center gap-1.5 bg-surface px-3 text-[13px] font-semibold text-print-deep", m.fadeIn)}>
                <Icon name="tag" size={16} className="text-print" /> From ₹{startingRate} per page
              </span>
            ) : null}
            <Link href="/print/orders" className="inline-flex h-8 items-center gap-1 px-2 text-[14px] font-semibold text-link hover:underline">
              My print orders <Icon name="chevronRight" size={14} />
            </Link>
          </div>
        </div>

        <div ref={ref} aria-hidden className="relative hidden h-[260px] w-[300px] md:block" style={{ ["--p" as string]: 0 } as CSSProperties}>
          <div className="absolute inset-0">
            <div className="absolute left-1/2 top-0 h-[260px] w-[300px] -translate-x-1/2" style={{ transform: "translate(-50%, calc(var(--p) * -40px))" } as CSSProperties}>
              {sheets.map((s) => (
                <div key={s.i} className="absolute left-[78px] top-[18px] h-[150px] w-[144px]" style={{ transform: `translate(calc(var(--p) * ${s.x}px), calc(var(--p) * ${s.y}px)) rotate(calc(var(--p) * ${s.rot}deg))`, zIndex: s.i } as CSSProperties}>
                  <div className={cn(r12, "h-full w-full bg-surface p-4 shadow-[0_6px_18px_rgba(19,60,105,.14)]", m.sheetUp)} style={{ ["--i" as string]: s.i } as CSSProperties /* slop-ok[shadow]: brief v3 §11.4 print hero paper stack, art not chrome */}>
                    <div className="h-2 w-16 rounded-xs bg-print" />
                    <div className="mt-3 space-y-2">
                      {[88, 100, 72, 94, 60].map((w, k) => (
                        <div key={k} className="h-1.5 rounded-xs bg-[#dbe5f7]" style={{ width: `${w}%` }} />
                      ))}
                    </div>
                    <div className="mt-3 h-8 w-full rounded-xs bg-print-tint" />
                  </div>
                </div>
              ))}
              <Image src={asset("/illustrations/print/print-machine.webp")} alt="" width={630} height={546} priority className={cn("absolute bottom-0 left-1/2 z-10 h-auto w-[232px] -translate-x-1/2", m.artIn)} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- Pieces ---------------- */

function UploadRow({ u }: { u: Uploading }) {
  const pct = Math.round(u.progress * 100);
  const C = 2 * Math.PI * 15;
  return (
    <li className={cn(r16, "flex items-center gap-3 border border-line bg-surface p-3", m.fadeIn)}>
      <ScanIllustration size={52} className="shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-semibold text-ink">{u.name}</p>
        <p className="text-[13px] text-ink-3">{pct < 100 ? `Uploading, ${formatBytes(u.sizeBytes)}` : "Counting pages"}</p>
        <div className={cn(capsule, "mt-2 h-1 overflow-hidden bg-[#dce7ff]")} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`Uploading ${u.name}`}>
          <div className={cn(capsule, "h-full w-full origin-left bg-print transition-transform duration-300 ease-out")} style={{ transform: `scaleX(${u.progress})` }} />
        </div>
      </div>
      <span className="relative grid h-11 w-11 shrink-0 place-items-center">
        <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90" aria-hidden>
          <circle cx="18" cy="18" r="15" fill="none" stroke="#dce7ff" strokeWidth="3" />
          <circle cx="18" cy="18" r="15" fill="none" stroke="var(--color-print)" strokeWidth="3" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - u.progress)} className="transition-[stroke-dashoffset] duration-300 ease-out" />
        </svg>
        <button type="button" onClick={() => u.abort.abort()} className="relative grid h-7 w-7 place-items-center circle text-ink-2 hover:bg-surface-3" aria-label={`Cancel uploading ${u.name}`}>
          <Icon name="close" size={14} strokeWidth={2.25} />
        </button>
      </span>
    </li>
  );
}

function Availability({
  pin,
  status,
  errorText,
  onRetry,
  editing,
  onEdit,
  pinInput,
  setPinInput,
  onSubmit,
}: {
  pin: string | null;
  status: "checking" | "error" | "ok" | "no" | "none";
  errorText: string | null;
  onRetry: () => void;
  editing: boolean;
  onEdit: () => void;
  pinInput: string;
  setPinInput: (v: string) => void;
  onSubmit: () => void;
}) {
  const valid = /^\d{6}$/.test(pinInput);
  return (
    <div className="mt-4" aria-live="polite">
      {editing ? (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
        >
          <label htmlFor="print-pin" className="sr-only">
            Delivery pincode
          </label>
          <input
            id="print-pin"
            name="print-pin"
            inputMode="numeric"
            autoComplete="postal-code"
            maxLength={6}
            placeholder={pin ?? "Delivery pincode"}
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ""))}
            className={cn(r12, "h-11 w-full max-w-[220px] border border-line bg-surface px-3.5 text-[16px] tabular-nums text-ink outline-none placeholder:text-ink-4 focus:border-brand-focus focus:ring-2 focus:ring-brand-focus/25")}
          />
          <button type="submit" disabled={!valid} className={cn(r12, "h-11 bg-surface-3 px-5 text-[15px] font-semibold text-ink transition-[background-color,opacity,transform] hover:bg-[#e9edf2] active:scale-[.97] disabled:opacity-50")}>
            Check
          </button>
        </form>
      ) : null}
      {status === "none" ? (
        <p className="mt-2 text-[14px] text-ink-3">Enter the pincode you want the prints delivered to.</p>
      ) : status === "checking" ? (
        <p className="mt-3 flex items-center gap-2 text-[14px] text-ink-2">
          <Spinner className="text-print" /> Checking {pin}
        </p>
      ) : status === "error" ? (
        <div className="mt-3">
          <ErrorNote text={errorText ?? "Could not check this pincode."} onRetry={onRetry} />
        </div>
      ) : status === "ok" ? (
        <div className={cn(r12, "mt-3 flex items-center gap-3 bg-ok-ground px-4 py-3", m.fadeIn)}>
          <span className="circle grid h-7 w-7 place-items-center bg-ok text-surface">
            <Icon name="check" size={16} strokeWidth={2.5} />
          </span>
          <p className="min-w-0 flex-1 text-[15px] font-semibold text-ok">Printing delivers to {pin}</p>
          {!editing ? (
            <button type="button" onClick={onEdit} className="text-[14px] font-semibold text-link hover:underline">
              Change
            </button>
          ) : null}
        </div>
      ) : (
        <div className={cn(r16, "mt-3 flex flex-col items-center gap-4 bg-surface-2 p-5 text-center sm:flex-row sm:text-left", m.fadeIn)}>
          <Image src={asset("/illustrations/print/print-not-available.webp")} alt="" width={592} height={392} className="h-auto w-[180px] shrink-0" />
          <div className="min-w-0">
            <p className="text-[17px] font-semibold text-ink">Sorry, we do not print for {pin} yet</p>
            <p className="mt-1 text-[14px] text-ink-2">We are working on expanding our delivery network. Try another pincode.</p>
            {!editing ? (
              <button type="button" onClick={onEdit} className={cn(r12, "mt-3 h-11 border border-line bg-surface px-5 text-[15px] font-semibold text-ink hover:bg-surface-2")}>
                Change delivery pincode
              </button>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}

function AddressChoice({ list, loading, value, onChange }: { list: Address[]; loading: boolean; value: number | null; onChange: (id: number) => void }) {
  if (loading) return <div className={cn(r12, "skeleton h-[72px] w-full")} />;
  if (!list.length)
    return (
      <div className={cn(r12, "flex items-center justify-between gap-3 bg-surface-2 px-4 py-3.5")}>
        <p className="text-[15px] text-ink-2">Add a delivery address to continue.</p>
        <Link href="/account/addresses" className="shrink-0 text-[15px] font-semibold text-link hover:underline">
          Add address
        </Link>
      </div>
    );
  return (
    <OptionCards
      name="address"
      label="Deliver to"
      cols="grid-cols-1 sm:grid-cols-2"
      value={value === null ? null : String(value)}
      onChange={(v) => onChange(Number(v))}
      options={list.map((a) => ({
        value: String(a.id),
        label: a.label || [a.firstName, a.lastName].filter(Boolean).join(" ") || "Address",
        sub: `${[a.addressLine1, a.addressLine2, a.city].filter(Boolean).join(", ")} ${a.pincode}`,
        icon: "pin" as const,
      }))}
    />
  );
}

function Summary({
  hasFiles,
  quote,
  quoting,
  quoteError,
  onRetry,
  totalPages,
  docsCount,
  copies,
  addressChosen,
  blocker,
  placing,
  placeError,
  onPlace,
  note,
  signedIn,
}: {
  hasFiles: boolean;
  quote?: PrintQuote;
  quoting: boolean;
  quoteError: string | null;
  onRetry: () => void;
  totalPages: number;
  docsCount: number;
  copies: number;
  addressChosen: boolean;
  blocker: string | null;
  placing: boolean;
  placeError: string | null;
  onPlace: () => void;
  note?: string;
  signedIn: boolean;
}) {
  const dc = quote?.deliveryCharge;
  const delivery = !quote ? null : dc ? (dc.feePaise === 0 ? "Free" : rupeesFromPaise(dc.feePaise)) : addressChosen ? "Updating" : "Choose an address";
  return (
    <section className={cn(r20, "bg-surface p-5 sm:p-6")} aria-labelledby="print-price">
      <h2 id="print-price" className="text-[20px] font-semibold leading-[25px] text-ink">
        Price summary
      </h2>
      {!hasFiles ? (
        <div className="mt-4 flex items-center gap-3.5">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-sm bg-print-tint text-print">
            <Icon name="doc" size={24} />
          </span>
          <p className="text-[15px] leading-[22px] text-ink-2">Your price shows here after you upload a file.</p>
        </div>
      ) : quoteError ? (
        <div className="mt-4">
          <ErrorNote text={quoteError} onRetry={onRetry} />
        </div>
      ) : !quote ? (
        <div className="mt-4 space-y-3" aria-hidden={!blocker}>
          {blocker ? <p className="text-[15px] text-ink-2">{blocker}</p> : null}
          <div className="skeleton h-4 w-full" />
          <div className="skeleton h-4 w-2/3" />
          <div className="skeleton h-7 w-1/2" />
        </div>
      ) : (
        <dl className={cn("mt-4 text-[15px] transition-opacity duration-200", quoting && "opacity-60")} aria-busy={quoting || undefined}>
          <SumRow k={`${docsCount} ${docsCount === 1 ? "file" : "files"}, ${copies} ${copies === 1 ? "copy" : "copies"}`} v={`${totalPages} ${totalPages === 1 ? "page" : "pages"}`} />
          {quote.discountPaise && quote.subtotalPaise ? (
            <>
              <SumRow k="Print charges" v={rupeesFromPaise(quote.subtotalPaise)} />
              <SumRow k={quote.discountLabel || "Print discount"} v={`-${rupeesFromPaise(quote.discountPaise)}`} ok />
            </>
          ) : (
            <SumRow k="Print charges" v={rupeesFromPaise((quote.totalPaise ?? 0) - (quote.deliveryPaise ?? 0))} />
          )}
          <SumRow k="Delivery" v={delivery ?? ""} ok={delivery === "Free"} muted={!dc} />
          <SumRow k={`GST (${quote.gstPercent}%, included)`} v={rupeesFromPaise(quote.gstPaise)} muted />
          <div className="mt-3 flex items-baseline justify-between border-t border-dashed border-line-strong pt-4">
            <dt className="text-[17px] font-semibold text-ink">Total</dt>
            <dd className="text-[28px] font-bold leading-8 tracking-[-0.01em] text-ink">
              <AnimatedNumber value={quote.totalPaise} format={rupeesFromPaise} pop />
            </dd>
          </div>
          {quote.delivery?.label ? (
            <p className="mt-2 flex items-center gap-1.5 text-[14px] font-semibold text-ok">
              <Icon name="clock" size={16} /> {quote.delivery.label}
            </p>
          ) : null}
        </dl>
      )}
      {signedIn ? (
        <div className="mt-5 hidden lg:block">
          <button type="button" onClick={onPlace} disabled={!!blocker || placing} className={primaryCta("w-full")} aria-busy={placing || undefined}>
            {placing ? <Spinner /> : null}
            Place print order
          </button>
          {blocker && hasFiles ? <p className="mt-2 text-center text-[13px] text-ink-3">{blocker}</p> : null}
        </div>
      ) : null}
      {placeError ? (
        <p className={cn(r12, "mt-3 bg-bad-ground px-3.5 py-2.5 text-[14px] text-bad")} role="alert">
          {placeError}
        </p>
      ) : null}
      <p className="mt-4 flex items-center gap-1.5 text-[13px] text-ink-3">
        <Icon name="shield" size={16} /> Pay online or with your wallet.
      </p>
      {note ? <p className="mt-2 text-[13px] text-ink-3">{note}</p> : null}
    </section>
  );
}

function SumRow({ k, v, ok, muted }: { k: string; v: string; ok?: boolean; muted?: boolean }) {
  return (
    <div className="flex justify-between gap-3 py-1.5">
      <dt className="text-ink-2">{k}</dt>
      <dd className={cn("text-right tabular-nums", ok ? "font-semibold text-ok" : muted ? "text-ink-3" : "font-medium text-ink")}>{v}</dd>
    </div>
  );
}

function Spinner({ className }: { className?: string }) {
  return <span className={cn("inline-block h-[18px] w-[18px] animate-spin circle border-2 border-current border-r-transparent", className)} aria-hidden />;
}
