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
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Honeypot, isBotSubmission } from "@/components/ui/primitives";
import { useStartedAt } from "@/components/services/ui";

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
          className="h-12 min-w-0 flex-1 rounded-md border border-line-strong bg-surface px-3 text-[16px] uppercase tracking-normal text-ink placeholder:normal-case placeholder:text-ink-4 outline-none focus:border-ink-2"
        />
        <Button type="submit" size="lg" loading={state.kind === "loading"} disabled={!clean(code)}>
          Verify
        </Button>
      </form>

      <div className="mt-5" aria-live="polite">
        {state.kind === "found" ? (
          <section className="rounded-lg border border-ok bg-surface">
            <header className="flex items-center gap-2 border-b border-line bg-ok-ground px-4 py-3 text-ok">
              <Icon name="certificate" size={22} />
              <h2 className="text-[16px] font-bold">Certificate verified</h2>
            </header>
            <dl className="divide-y divide-line text-[15px]">
              {(
                [
                  ["Student name", state.c.studentName],
                  ["Course", state.c.courseName],
                  ["Hours completed", state.c.courseHours != null && state.c.courseHours !== "" ? `${state.c.courseHours} hours` : null],
                  ["Certificate no.", state.c.certificateCode],
                  ["Date of birth", state.c.dob ? formatDate(state.c.dob) : null],
                  ["Award date", state.c.awardDate ? formatDate(state.c.awardDate) : null],
                ] as [string, string | null][]
              )
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k} className="grid grid-cols-5 gap-3 px-4 py-3">
                    <dt className="col-span-2 text-ink-3">{k}</dt>
                    <dd className="col-span-3 font-semibold text-ink">{v}</dd>
                  </div>
                ))}
            </dl>
          </section>
        ) : state.kind === "missing" ? (
          <div className="rounded-lg border border-bad/40 bg-bad-ground px-4 py-3 text-[14px] text-bad" role="alert">
            <p className="font-bold">No certificate found for {state.code}</p>
            <p className="mt-0.5">Check the number printed on the certificate and try again. If it still does not match, email contact@kitabwalah.com with a photo of the certificate.</p>
          </div>
        ) : state.kind === "error" ? (
          <p className="rounded-md bg-bad-ground px-4 py-3 text-[14px] text-bad" role="alert">
            {state.message}
          </p>
        ) : null}
      </div>
    </div>
  );
}
