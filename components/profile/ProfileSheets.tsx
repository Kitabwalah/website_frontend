"use client";
/**
 * Profile bottom sheets, as in the app (components/profile/*BottomSheet):
 * edit profile (name, photo, phone and email by OTP), contact us, share and
 * feedback. Phones get a sheet, desktop a centred dialog (checkout/Sheet).
 */
import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { SITE_URL } from "@/lib/config";
import { cn } from "@/lib/format";
import { Button, Input, Row, Textarea } from "@/components/checkout/kit";
import { Sheet } from "@/components/checkout/Sheet";
import { Icon } from "@/components/ui/Icon";
import { toast } from "@/components/ui/Toast";
import { CONTACT } from "@/components/content/contact";
import { feedbackApi, profileApi, uploadProfilePhoto, uploadStatusApi, type UserProfile } from "@/components/account/accountApi";
import { WavingMascot } from "./art";
import s from "./profile.module.css";

export function displayName(p: UserProfile | null | undefined, fallback?: string | null) {
  if (!p) return fallback || "";
  return p.displayName || [p.firstName, p.lastName].filter(Boolean).join(" ") || fallback || "";
}

/* ------------------------------- Edit profile ------------------------------- */

export function EditProfileSheet({ open, onClose, profile }: { open: boolean; onClose: () => void; profile: UserProfile }) {
  const qc = useQueryClient();
  const user = useAuth((st) => st.user);
  const setUser = useAuth((st) => st.setUser);
  const [name, setName] = useState(displayName(profile));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [canPhoto, setCanPhoto] = useState(false);
  const [change, setChange] = useState<"phone" | "email" | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    let live = true;
    void uploadStatusApi.available().then((ok) => live && setCanPhoto(ok));
    return () => {
      live = false;
    };
  }, [open]);

  useEffect(() => () => (preview ? URL.revokeObjectURL(preview) : undefined), [preview]);

  const pick = (f: File | undefined) => {
    if (!f) return;
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return setErr("Choose a JPG, PNG or WebP photo.");
    if (f.size > 5 * 1024 * 1024) return setErr("That photo is over 5 MB. Choose a smaller one.");
    setErr(null);
    setPhoto(f);
    setRemovePhoto(false);
    setPreview(URL.createObjectURL(f));
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim().replace(/\s+/g, " ");
    if (!trimmed) return setErr("Enter your name");
    setBusy(true);
    setErr(null);
    try {
      const [firstName, ...rest] = trimmed.split(" ");
      const profilePicture = photo ? await uploadProfilePhoto(photo) : removePhoto ? "" : undefined;
      const next = await profileApi.update({ firstName, ...(rest.length ? { lastName: rest.join(" ") } : {}), displayName: trimmed, ...(profilePicture !== undefined ? { profilePicture } : {}) });
      qc.setQueryData(["profile"], next);
      if (user) setUser({ ...user, name: trimmed, displayName: trimmed, firstName: next.firstName, lastName: next.lastName });
      toast.ok("Profile saved");
      onClose();
    } catch (e2) {
      setErr(errorMessage(e2, "Could not save your profile."));
    } finally {
      setBusy(false);
    }
  };

  const avatarSrc = preview ?? (removePhoto ? null : profile.profilePicture);
  const initial = (name.trim() || "K").charAt(0).toUpperCase();

  if (change) return <ChangeIdentifierSheet kind={change} onClose={() => setChange(null)} />;

  return (
    <Sheet open={open} onClose={onClose} title="Edit profile">
      <form onSubmit={save} className="space-y-5">
        <div className="flex items-center gap-4">
          <span className={s.avatar} aria-hidden>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {avatarSrc ? <img src={avatarSrc} alt="" /> : initial}
          </span>
          {canPhoto ? (
            <div className="flex flex-wrap gap-2">
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
              <Button type="button" size="sm" variant="secondary" onClick={() => fileRef.current?.click()}>
                <Icon name="camera" size={16} /> {avatarSrc ? "Change photo" : "Add photo"}
              </Button>
              {avatarSrc ? (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setPhoto(null);
                    setPreview(null);
                    setRemovePhoto(true);
                  }}
                >
                  Remove
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
        <Input label="Your name" name="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} autoComplete="name" />
        <div className={cn("overflow-hidden border border-line", s.card)}>
          <Row icon="phone" tint="ok" title="Mobile number" subtitle={profile.phone ? `+91 ${profile.phone}` : "Not added"} value={<span className="text-[15px] font-semibold text-link">{profile.phone ? "Change" : "Add"}</span>} onClick={() => setChange("phone")} />
          <Row icon="mail" tint="print" title="Email" subtitle={profile.email ?? "Not added"} value={<span className="text-[15px] font-semibold text-link">{profile.email ? "Change" : "Add"}</span>} onClick={() => setChange("email")} />
        </div>
        {err ? <p className="text-[13px] text-bad">{err}</p> : null}
        <Button type="submit" size="lg" className="w-full" loading={busy}>
          Save
        </Button>
      </form>
    </Sheet>
  );
}

/** Phone / email change: the code goes to the new value; nothing changes until it is confirmed. */
function ChangeIdentifierSheet({ kind, onClose }: { kind: "phone" | "email"; onClose: () => void }) {
  const qc = useQueryClient();
  const user = useAuth((st) => st.user);
  const setUser = useAuth((st) => st.setUser);
  const [value, setValue] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"value" | "otp">("value");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const ok = kind === "phone" ? /^[6-9]\d{9}$/.test(value) : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

  const send = async () => {
    setBusy(true);
    setErr(null);
    try {
      if (kind === "phone") await profileApi.changePhoneRequest(value);
      else await profileApi.changeEmailRequest(value);
      setStep("otp");
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const confirm = async () => {
    setBusy(true);
    setErr(null);
    try {
      if (kind === "phone") await profileApi.changePhoneConfirm(value, otp);
      else await profileApi.changeEmailConfirm(value, otp);
      await qc.invalidateQueries({ queryKey: ["profile"] });
      if (user) setUser({ ...user, [kind]: value });
      toast.ok(kind === "phone" ? "Mobile number updated" : "Email updated");
      onClose();
    } catch (e) {
      setErr(errorMessage(e, "That code did not work."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open onClose={onClose} title={kind === "phone" ? "Change mobile number" : "Change email"}>
      {step === "value" ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (ok) void send();
          }}
          className="space-y-3"
        >
          <Input
            label={kind === "phone" ? "New mobile number" : "New email address"}
            name="value"
            autoFocus
            inputMode={kind === "phone" ? "numeric" : "email"}
            maxLength={kind === "phone" ? 10 : 100}
            value={value}
            onChange={(e) => setValue(kind === "phone" ? e.target.value.replace(/\D/g, "") : e.target.value.trim())}
            hint="We send a code to the new one. Your account changes only after you enter it."
          />
          {err ? <p className="text-[13px] text-bad">{err}</p> : null}
          <Button type="submit" size="lg" className="w-full" disabled={!ok} loading={busy}>
            Send code
          </Button>
        </form>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (otp.length >= 4) void confirm();
          }}
          className="space-y-3"
        >
          <p className="text-[15px] text-ink-2">Enter the code sent to {kind === "phone" ? `+91 ${value}` : value}.</p>
          <Input label="Code" name="otp" autoFocus inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} />
          {err ? <p className="text-[13px] text-bad">{err}</p> : null}
          <Button type="submit" size="lg" className="w-full" disabled={otp.length < 4} loading={busy}>
            Confirm
          </Button>
          <button type="button" onClick={() => setStep("value")} className="w-full text-center text-[15px] font-semibold text-link hover:underline">
            Use a different {kind === "phone" ? "number" : "email"}
          </button>
        </form>
      )}
    </Sheet>
  );
}

/* --------------------------------- Contact --------------------------------- */

export function ContactSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Contact us">
      <div className="mb-4 flex items-center gap-3">
        <WavingMascot size={64} />
        <p className="text-[15px] text-ink-2">Our support team is available {CONTACT.hours}.</p>
      </div>
      <div className={cn("overflow-hidden border border-line", s.card)}>
        <Row icon="phone" tint="ok" title="Call us" subtitle={CONTACT.phoneDisplay} href={`tel:${CONTACT.phone}`} external />
        <Row icon="whatsapp" tint="ok" title="WhatsApp" subtitle="Chat with the support team" href={`https://wa.me/${CONTACT.whatsapp}`} external />
        <Row icon="mail" tint="print" title="Email" subtitle={CONTACT.supportEmail} href={`mailto:${CONTACT.supportEmail}`} external />
        <Row icon="chat" tint="brand" title="Support chats" subtitle="Your chats with our team" href="/support" />
      </div>
    </Sheet>
  );
}

/* ---------------------------------- Share ---------------------------------- */

export function ShareSheet({ open, onClose, code }: { open: boolean; onClose: () => void; code?: string | null }) {
  const text = code ? `I buy my books on Kitabwalah. Use my code ${code} when you sign up: ${SITE_URL}` : `I buy my books on Kitabwalah: ${SITE_URL}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      toast.ok("Link copied");
    } catch {
      toast.info(text);
    }
  };
  const native = async () => {
    try {
      await navigator.share({ title: "Kitabwalah", text, url: SITE_URL });
      onClose();
    } catch {
      /* closed */
    }
  };
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";
  return (
    <Sheet open={open} onClose={onClose} title="Share Kitabwalah">
      <p className={cn("mb-4 p-4 text-[15px] leading-[22px] text-ink", s.codeBox)}>{text}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {canShare ? (
          <Button size="lg" onClick={native}>
            <Icon name="share" size={18} /> Share
          </Button>
        ) : null}
        <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-[52px] items-center justify-center gap-2 rounded-md bg-ok-ground text-[17px] font-semibold text-ok" /* slop-ok[rounded]: brief v3 §6.1 button radius */>
          <Icon name="whatsapp" size={18} /> WhatsApp
        </a>
        <Button size="lg" variant="secondary" onClick={copy} className={canShare ? "sm:col-span-2" : ""}>
          <Icon name="copy" size={18} /> Copy link
        </Button>
      </div>
    </Sheet>
  );
}

/* --------------------------------- Feedback -------------------------------- */

export function FeedbackSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [rating, setRating] = useState(0);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const send = async () => {
    setBusy(true);
    setErr(null);
    try {
      await feedbackApi.send(rating, text);
      toast.ok("Thanks. Our team reads every message.");
      setRating(0);
      setText("");
      onClose();
    } catch (e) {
      setErr(errorMessage(e, "Could not send your feedback."));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Sheet open={open} onClose={onClose} title="Your feedback">
      <p className="text-[15px] text-ink-2">How is Kitabwalah working for you?</p>
      <div className="my-4 flex gap-2" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} out of 5`} onClick={() => setRating(n)} className="press grid h-11 w-11 place-items-center circle hover:bg-surface-3">
            <Icon name="star" size={28} filled={n <= rating} className={n <= rating ? "text-star" : "text-ink-4"} />
          </button>
        ))}
      </div>
      <Textarea label="Tell us more (optional)" rows={4} value={text} maxLength={5000} onChange={(e) => setText(e.target.value)} placeholder="What should we fix or add?" />
      {err ? <p className="mt-2 text-[13px] text-bad">{err}</p> : null}
      <Button size="lg" className="mt-4 w-full" loading={busy} disabled={!rating && text.trim().length < 3} onClick={send}>
        Send feedback
      </Button>
    </Sheet>
  );
}
