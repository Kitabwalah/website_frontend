"use client";
/**
 * Enterprise and advertise inquiry forms (POST /leads), mapped like the app's
 * buildLeadRequest: only fields that pass CreateLeadDto, extras folded into
 * `message` as labelled lines, and a valid phone or email required.
 */
import { useState } from "react";
import { errorMessage } from "@/lib/api";
import { track } from "@/lib/analytics";
import { Button } from "@/components/ui/Button";
import { Honeypot, Input, isBotSubmission } from "@/components/ui/primitives";
import { EMAIL_RE, leadsApi, normalizeMobile, type LeadType } from "../api";
import { Chips, InfoNote, Textarea, useStartedAt } from "../ui";

interface Choice {
  name: string;
  label: string;
  options: string[];
}

export function LeadForm({ type, orgLabel, choices, notesLabel, notesPlaceholder }: { type: LeadType; orgLabel: string; choices: Choice[]; notesLabel: string; notesPlaceholder?: string }) {
  const started = useStartedAt();
  const [picked, setPicked] = useState<Record<string, string | null>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  if (done) return <InfoNote icon="check">Thanks. Our team has your details and will get in touch soon.</InfoNote>;

  const submit = async (form: HTMLFormElement) => {
    if (isBotSubmission(form, started.current)) return;
    const d = new FormData(form);
    const s = (k: string) => String(d.get(k) ?? "").trim();
    const organization = s("organization").slice(0, 255);
    const name = (s("contactName") || organization).slice(0, 200);
    const phone = normalizeMobile(s("phone"));
    const email = s("email").toLowerCase();
    const e: Record<string, string> = {};
    if (organization.length < 2) e.organization = `Enter the ${orgLabel.toLowerCase()}.`;
    if (s("phone") && !phone) e.phone = "Enter a 10-digit mobile number.";
    if (email && !EMAIL_RE.test(email)) e.email = "Enter a valid email.";
    if (!phone && !(email && EMAIL_RE.test(email))) e.phone = e.phone ?? "Enter a 10-digit mobile number or a valid email address.";
    setErrors(e);
    if (Object.keys(e).length) return;
    const details: [string, string][] = [...choices.map((c) => [c.label, picked[c.name] ?? ""] as [string, string]), [notesLabel, s("notes")]];
    const message = details
      .filter(([, v]) => v)
      .map(([k, v]) => `${k}: ${v}`)
      .join("\n")
      .slice(0, 5000);
    setBusy(true);
    setFormError(null);
    try {
      await leadsApi.create({
        type,
        name,
        organization,
        ...(phone ? { phone } : {}),
        ...(email ? { email } : {}),
        ...(s("city") ? { city: s("city").slice(0, 100) } : {}),
        ...(message ? { message } : {}),
      });
      track("generate_lead", { form: type });
      setDone(true);
    } catch (err) {
      setFormError(errorMessage(err, "Could not send your details. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      className="relative space-y-4"
      noValidate
      onSubmit={(ev) => {
        ev.preventDefault();
        submit(ev.currentTarget);
      }}
    >
      <Honeypot />
      <Input label={orgLabel} name="organization" maxLength={255} error={errors.organization} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Your name" name="contactName" maxLength={200} />
        <Input label="City" name="city" maxLength={100} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Mobile number" name="phone" inputMode="tel" maxLength={14} error={errors.phone} />
        <Input label="Email" name="email" type="email" maxLength={200} error={errors.email} />
      </div>
      {choices.map((c) => (
        <Chips key={c.name} name={c.name} label={c.label} value={picked[c.name] ?? null} onChange={(v) => setPicked((p) => ({ ...p, [c.name]: v }))} options={c.options.map((o) => ({ value: o, label: o }))} />
      ))}
      <Textarea label={notesLabel} optional name="notes" maxLength={4000} placeholder={notesPlaceholder} />
      {formError ? (
        <p className="text-[13px] text-bad" role="alert">
          {formError}
        </p>
      ) : null}
      <Button type="submit" size="lg" loading={busy}>
        Send inquiry
      </Button>
    </form>
  );
}
