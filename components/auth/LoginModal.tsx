"use client";
import { asset } from "@/lib/assets";
/** Phone OTP login (WhatsApp then SMS, same as the app), with email OTP as the
 *  alternative. Opens from anywhere via useAuth().openLogin(reason). */
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { authApi, useAuth } from "@/lib/auth";
import { errorMessage } from "@/lib/api";
import { Button, kitStyles } from "@/components/checkout/kit";
import { Sheet } from "@/components/checkout/Sheet";
import { Honeypot, isBotSubmission } from "@/components/ui/primitives";
import { track } from "@/lib/analytics";
import { toast } from "@/components/ui/Toast";

type Mode = "phone" | "email";

export function LoginModal() {
  const open = useAuth((s) => s.loginOpen);
  // Mounted fresh on every open, so each login starts from the number step
  return open ? <LoginDialog /> : null;
}

function LoginDialog() {
  const reason = useAuth((s) => s.loginReason);
  const close = useAuth((s) => s.closeLogin);
  const setSession = useAuth((s) => s.setSession);

  const [mode, setMode] = useState<Mode>("phone");
  const [step, setStep] = useState<"id" | "otp">("id");
  const [id, setId] = useState("");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(0);
  const started = useRef(0);
  const otpRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    started.current = Date.now();
  }, []);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  useEffect(() => {
    if (step === "otp") otpRef.current?.focus();
  }, [step]);

  const phoneOk = /^[6-9]\d{9}$/.test(id);
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(id);
  const idOk = mode === "phone" ? phoneOk : emailOk;

  const send = async (form?: HTMLFormElement) => {
    if (form && isBotSubmission(form, started.current)) return;
    setBusy(true);
    setError(null);
    try {
      if (mode === "phone") await authApi.sendOtp(id);
      else await authApi.sendEmailOtp(id);
      setStep("otp");
      setResendIn(30);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    setBusy(true);
    setError(null);
    try {
      const s = mode === "phone" ? await authApi.verifyOtp(id, otp) : await authApi.verifyEmailOtp(id, otp);
      setSession(s);
      track(s.isNewUser ? "sign_up" : "login", { method: mode });
      toast.ok(s.isNewUser ? "Welcome to Kitabwalah" : "Logged in");
    } catch (e) {
      setError(errorMessage(e, "That code did not work. Check it and try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open onClose={close} title={step === "id" ? "Log in or sign up" : "Enter the code"}>
      <div className="mx-auto max-w-[400px]">
        <div className={`flex flex-col items-center text-center ${kitStyles.push}`} key={step}>
          {/* slop-ok[rounded,shadow]: brief v3 §6.1 iOS radius scale; v3 §6.2 elevation (floating layer, control thumb, cta glow or plate hover) */}
          <span className="grid h-16 w-16 place-items-center rounded-xl bg-brand shadow-[var(--shadow-cta)]">
            {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
            <Image src={asset("/brand/kicon.png")} alt="" width={44} height={44} className="rounded-md" />
          </span>
          <p id="login-title" className="mt-4 max-w-[320px] text-[15px] leading-[22px] text-ink-2">
            {step === "id" ? reason ?? "Use the same account as the Kitabwalah app." : `Sent to ${mode === "phone" ? `+91 ${id}` : id}`}
          </p>
        </div>

        {step === "id" ? (
          <form
            className="relative mt-6"
            onSubmit={(e) => {
              e.preventDefault();
              if (idOk) void send(e.currentTarget);
            }}
          >
            <Honeypot />
            {mode === "phone" ? (
              /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
              <div className="flex h-[52px] items-center rounded-md border border-line bg-surface transition-shadow focus-within:border-brand-focus focus-within:ring-2 focus-within:ring-brand-focus/30">
                <span className="flex h-full items-center border-r border-line px-3.5 text-[17px] font-semibold text-ink-2">+91</span>
                <input
                  autoFocus
                  inputMode="numeric"
                  autoComplete="tel-national"
                  maxLength={10}
                  value={id}
                  onChange={(e) => setId(e.target.value.replace(/\D/g, ""))}
                  placeholder="Mobile number"
                  aria-label="Mobile number"
                  className="h-full min-w-0 flex-1 bg-transparent px-3.5 text-[17px] tracking-wide text-ink outline-none placeholder:text-ink-4"
                />
              </div>
            ) : (
              <input
                autoFocus
                type="email"
                autoComplete="email"
                value={id}
                onChange={(e) => setId(e.target.value.trim())}
                placeholder="Email address"
                aria-label="Email address"
                // slop-ok[rounded]: brief v3 §6.1 iOS radius scale
                className="h-[52px] w-full rounded-md border border-line bg-surface px-3.5 text-[17px] text-ink outline-none focus:border-brand-focus focus:ring-2 focus:ring-brand-focus/30 placeholder:text-ink-4"
              />
            )}
            {error ? <p className="mt-2 text-[13px] text-bad">{error}</p> : null}
            <Button type="submit" size="lg" glow className="mt-4 w-full" disabled={!idOk} loading={busy}>
              Get code
            </Button>
            <button
              type="button"
              onClick={() => {
                setMode(mode === "phone" ? "email" : "phone");
                setId("");
                setError(null);
              }}
              className="mt-4 w-full text-center text-[15px] font-semibold text-link hover:underline"
            >
              {mode === "phone" ? "Use email instead" : "Use mobile number instead"}
            </button>
          </form>
        ) : (
          <form
            className="mt-6"
            onSubmit={(e) => {
              e.preventDefault();
              if (otp.length >= 4) void verify();
            }}
          >
            <input
              ref={otpRef}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
              placeholder="6-digit code"
              aria-label="One-time code"
              // slop-ok[rounded]: brief v3 §6.1 iOS radius scale
              className="h-14 w-full rounded-md border border-line bg-surface px-3.5 text-center text-[24px] font-bold tracking-[0.4em] text-ink outline-none focus:border-brand-focus focus:ring-2 focus:ring-brand-focus/30 placeholder:text-[15px] placeholder:font-normal placeholder:tracking-normal placeholder:text-ink-4"
            />
            {error ? <p className="mt-2 text-[13px] text-bad">{error}</p> : null}
            <Button type="submit" size="lg" glow className="mt-4 w-full" disabled={otp.length < 4} loading={busy}>
              Verify and continue
            </Button>
            <div className="mt-4 flex items-center justify-between text-[15px]">
              <button type="button" className="font-semibold text-link hover:underline" onClick={() => setStep("id")}>
                Change {mode === "phone" ? "number" : "email"}
              </button>
              <button type="button" disabled={resendIn > 0 || busy} onClick={() => void send()} className="font-semibold text-link disabled:text-ink-3">
                {resendIn > 0 ? `Resend in ${resendIn}s` : "Resend code"}
              </button>
            </div>
          </form>
        )}
        <p className="mt-6 text-center text-[12px] leading-[17px] text-ink-3">
          By continuing you agree to our <Link href="/pages/terms-and-conditions" onClick={close} className="underline">Terms</Link> and <Link href="/pages/privacy-policy" onClick={close} className="underline">Privacy policy</Link>.
        </p>
      </div>
    </Sheet>
  );
}
