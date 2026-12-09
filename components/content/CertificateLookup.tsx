"use client";
/**
 * Intern certificate lookup: GET /certificates/verify?code= returns
 * { studentName, courseName, courseHours, certificateCode, dob, awardDate }.
 * One request per submit (no live typing), honeypot, and the code is kept in
 * the URL so a verifier can share the result link.
 */
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api, ApiError, errorMessage } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { Honeypot, isBotSubmission } from "@/components/ui/primitives";
import { useStartedAt } from "@/components/services/ui";
import { e1, primaryCta, r12, r16, r28 } from "@/components/services/shape";
import { SuccessTick } from "@/components/services/motion";
import m from "@/components/services/motion.module.css";

interface Certificate {
  studentName: string;
  courseName: string;
  courseHours: number | string | null;
  certificateCode: string;
  dob: string | null;
  awardDate: string | null;
}

type State = { kind: "idle" } | { kind: "loading" } | { kind: "found"; c: Certificate } | { kind: "missing"; code: string } | { kind: "error"; message: string };

const clean = (s: string) => s.trim().replace(/\s+/g, "").slice(0, 64);

export function CertificateLookup() {
  const params = useSearchParams();
  const router = useRouter();
  const started = useStartedAt();
  const [code, setCode] = useState(params.get("code") ?? "");
  const [state, setState] = useState<State>({ kind: "idle" });
  const lastAt = useRef(0);

  const lookup = async (raw: string) => {
    const c = clean(raw);
    if (!c) return;
    if (Date.now() - lastAt.current < 1500) return;
    lastAt.current = Date.now();
    setState({ kind: "loading" });
    try {
      const r = await api<Certificate>("/certificates/verify", { query: { code: c }, token: null });
      if (!r || !r.certificateCode) setState({ kind: "missing", code: c });
      else setState({ kind: "found", c: r });
    } catch (e) {
      if (e instanceof ApiError && (e.status === 404 || e.status === 400)) setState({ kind: "missing", code: c });
      else if (e instanceof ApiError && e.status === 429) setState({ kind: "error", message: "Too many lookups. Please wait a minute and try again." });
      else setState({ kind: "error", message: errorMessage(e, "Could not check the certificate right now.") });
    }
  };

  // A shared link (?code=) checks once on load.
  const initial = useRef(params.get("code"));
  useEffect(() => {
    if (initial.current) lookup(initial.current);
  }, []);

  return (
    <div>
      <form
        className="relative flex flex-col gap-2 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          if (isBotSubmission(e.currentTarget, initial.current ? undefined : started.current)) return;
          const c = clean(code);
          if (!c) return;
          router.replace(`/certificate-verification?code=${encodeURIComponent(c)}`, { scroll: false });
          lookup(c);
        }}
      >
        <Honeypot />
        <label htmlFor="cert-code" className="sr-only">
          Certificate number
        </label>
        <input
          id="cert-code"
          name="code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Enter certificate number"
          autoComplete="off"
          spellCheck={false}
          maxLength={64}
          className={`${r12} h-[52px] min-w-0 flex-1 border border-line bg-surface px-4 text-[17px] font-semibold uppercase tracking-[0.04em] text-ink placeholder:font-normal placeholder:normal-case placeholder:tracking-normal placeholder:text-ink-4 outline-none focus:border-brand-focus focus:ring-2 focus:ring-brand-focus/25`}
        />
        <button type="submit" disabled={!clean(code) || state.kind === "loading"} className={primaryCta("min-w-[140px]")} aria-busy={state.kind === "loading" || undefined}>
          {state.kind === "loading" ? <span className="inline-block h-[18px] w-[18px] animate-spin circle border-2 border-current border-r-transparent" aria-hidden /> : null}
          Verify
        </button>
      </form>

      <div className="mt-5" aria-live="polite">
        {state.kind === "found" ? (
          <section className={`${r28} ${e1} relative overflow-hidden bg-surface ${m.rise}`}>
            <div className="relative bg-ok-ground px-6 pb-6 pt-7 text-center">
              <div className="mx-auto w-fit">
                <SuccessTick size={84} />
              </div>
              <h2 className="mt-2 text-[24px] font-bold leading-[30px] tracking-[-0.004em] text-ok">Certificate verified</h2>
              <p className="mt-1 text-[15px] text-ink-2">This certificate was issued by Kitabwalah.</p>
            </div>
            <div className="px-6 pb-2 pt-5 text-center">
              <p className="text-[13px] font-semibold text-ink-3">Awarded to</p>
              <p className="mt-0.5 text-[30px] font-bold leading-9 tracking-[-0.01em] text-ink">{state.c.studentName}</p>
              {state.c.courseName ? <p className="mt-1 text-[17px] text-ink-2">{state.c.courseName}</p> : null}
            </div>
            <dl className="mx-6 mb-6 mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-sm bg-line-soft text-[15px]">
              {(
                [
                  ["Hours completed", state.c.courseHours != null && state.c.courseHours !== "" ? `${state.c.courseHours} hours` : null],
                  ["Certificate no.", state.c.certificateCode],
                  ["Date of birth", state.c.dob ? formatDate(state.c.dob) : null],
                  ["Award date", state.c.awardDate ? formatDate(state.c.awardDate) : null],
                ] as [string, string | null][]
              )
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k} className="bg-surface-2 px-4 py-3">
                    <dt className="text-[13px] text-ink-3">{k}</dt>
                    <dd className="mt-0.5 break-words font-semibold tabular-nums text-ink">{v}</dd>
                  </div>
                ))}
            </dl>
          </section>
        ) : state.kind === "missing" ? (
          <div className={`${r16} ${m.rise} bg-bad-ground px-5 py-4 text-[15px] text-bad`} role="alert">
            <p className="font-bold">No certificate found for {state.code}</p>
            <p className="mt-0.5">Check the number printed on the certificate and try again. If it still does not match, email contact@kitabwalah.com with a photo of the certificate.</p>
          </div>
        ) : state.kind === "error" ? (
          <p className={`${r16} bg-bad-ground px-5 py-4 text-[15px] text-bad`} role="alert">
            {state.message}
          </p>
        ) : null}
      </div>
    </div>
  );
}
