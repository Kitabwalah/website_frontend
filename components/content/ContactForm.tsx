"use client";
/**
 * Contact form. Signed in: opens a support ticket (POST /support/tickets), so
 * the reply arrives in Help and support and the app. Signed out: a lead
 * (POST /leads) with the phone or email to call back on.
 */
import Link from "next/link";
import { useState } from "react";
import { errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { track } from "@/lib/analytics";
import { Button } from "@/components/ui/Button";
import { Honeypot, isBotSubmission } from "@/components/ui/primitives";
import { createTaggedLead, EMAIL_RE, normalizeMobile, supportApi } from "@/components/services/api";
import { InfoNote, Select, Textarea, useSignedIn, useStartedAt, Field } from "@/components/services/ui";

const TOPICS = ["An order", "Payment or refund", "Return or replacement", "Printing", "Used books", "Bulk or school order", "Something else"];

export function ContactForm() {
  const { signedIn } = useSignedIn();
  const user = useAuth((s) => s.user);
  const started = useStartedAt();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState<{ ticketId?: number } | null>(null);

  if (done) {
    return (
      <InfoNote icon="check">
        {done.ticketId ? (
          <>
            Thanks, your message is ticket #{done.ticketId}. Follow the replies in{" "}
            <Link href={`/support/${done.ticketId}`} className="font-bold underline underline-offset-2">
              Help and support
            </Link>
            .
          </>
        ) : (
          "Thanks, your message has reached our team. We will call or email you back."
        )}
      </InfoNote>
    );
  }

  const submit = async (form: HTMLFormElement) => {
    if (isBotSubmission(form, started.current)) return;
    const d = new FormData(form);
    const s = (k: string) => String(d.get(k) ?? "").trim();
    const e: Record<string, string> = {};
    const name = s("name");
    const phone = normalizeMobile(s("phone"));
    const email = s("email").toLowerCase();
    const topic = s("topic");
    const message = s("message");
    if (name.length < 2) e.name = "Enter your name.";
    if (s("phone") && !phone) e.phone = "Enter a 10-digit mobile number.";
    if (email && !EMAIL_RE.test(email)) e.email = "Enter a valid email.";
    if (!signedIn && !phone && !email) e.phone = "Enter a mobile number or an email so we can reply.";
    if (message.length < 10) e.message = "Please write at least 10 characters.";
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    setFormError(null);
    try {
      if (signedIn) {
        const subject = `${topic || "Website message"}${s("order") ? `, order ${s("order")}` : ""}`.slice(0, 200);
        const extra = [phone ? `Phone: ${phone}` : "", email ? `Email: ${email}` : ""].filter(Boolean).join("\n");
        const t = await supportApi.create({ subject: subject.length >= 3 ? subject : "Website message", message: `${message}${extra ? `\n\n${extra}` : ""}`.slice(0, 5000) });
        setDone({ ticketId: t.id });
      } else {
        const details = [topic ? `Topic: ${topic}` : "", s("order") ? `Order: ${s("order")}` : "", message].filter(Boolean).join("\n");
        await createTaggedLead("contact", { name: name.slice(0, 200), ...(phone ? { phone } : {}), ...(email ? { email } : {}), message: details.slice(0, 4900) });
        setDone({});
      }
      track("generate_lead", { form: "contact" });
    } catch (err) {
      setFormError(errorMessage(err, "Could not send your message. Please try again."));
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
      <Field label="Name" name="name" maxLength={200} defaultValue={user?.name ?? ""} error={errors.name} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Mobile number" name="phone" inputMode="tel" maxLength={14} defaultValue={user?.phone ? String(user.phone).replace(/^\+?91/, "") : ""} error={errors.phone} />
        <Field label="Email" name="email" type="email" maxLength={200} defaultValue={user?.email ?? ""} error={errors.email} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label="Topic" optional name="topic" defaultValue="">
          <option value="">Choose a topic</option>
          {TOPICS.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </Select>
        <Field label="Order number (optional)" name="order" maxLength={40} />
      </div>
      <Textarea label="Message" name="message" maxLength={4000} error={errors.message} placeholder="How can we help?" />
      {formError ? (
        <p className="text-[13px] text-bad" role="alert">
          {formError}
        </p>
      ) : null}
      <Button type="submit" size="lg" loading={busy}>
        Send message
      </Button>
      {!signedIn ? <p className="text-[12px] text-ink-3">Signed-in customers get the reply inside Help and support and the app.</p> : null}
    </form>
  );
}
