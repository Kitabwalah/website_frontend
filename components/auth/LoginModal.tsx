"use client";
/** Phone OTP login (WhatsApp then SMS, same as the app), with email OTP as the
 *  alternative. Opens from anywhere via useAuth().openLogin(reason). */
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { authApi, useAuth } from "@/lib/auth";
import { errorMessage } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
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
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [close]);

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
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-ink/50 sm:items-center" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div role="dialog" aria-modal="true" aria-labelledby="login-title" className="relative w-full max-w-[420px] rounded-t-lg bg-surface p-6 sm:rounded-lg">
        <button onClick={close} className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-md text-ink-3 hover:bg-surface-2" aria-label="Close">
          <Icon name="close" />
        </button>
        <div className="flex items-center gap-3">
          <Image src="/brand/kicon.png" alt="" width={40} height={40} className="rounded-md" />
          <div>
            <h2 id="login-title" className="text-lg font-extrabold text-ink">{step === "id" ? "Log in or sign up" : "Enter the code"}</h2>
            <p className="text-[13px] text-ink-3">
              {step === "id" ? reason ?? "Use the same account as the Kitabwalah app." : `Sent to ${mode === "phone" ? `+91 ${id}` : id}`}
            </p>
          </div>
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
              <div className="flex h-12 items-center rounded-md border border-line-strong focus-within:border-ink-2">
                <span className="border-r border-line px-3 text-[15px] font-semibold text-ink-2">+91</span>
                <input
                  autoFocus
                  inputMode="numeric"
                  autoComplete="tel-national"
                  maxLength={10}
                  value={id}
                  onChange={(e) => setId(e.target.value.replace(/\D/g, ""))}
                  placeholder="Mobile number"
                  aria-label="Mobile number"
                  className="h-full flex-1 bg-transparent px-3 text-[16px] tracking-wide text-ink outline-none placeholder:text-ink-4"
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
                className="h-12 w-full rounded-md border border-line-strong bg-transparent px-3 text-[16px] text-ink outline-none focus:border-ink-2 placeholder:text-ink-4"
              />
            )}
            {error ? <p className="mt-2 text-[13px] text-bad">{error}</p> : null}
            <Button type="submit" size="lg" className="mt-4 w-full" disabled={!idOk} loading={busy}>
              Get code
            </Button>
            <button
              type="button"
              onClick={() => {
                setMode(mode === "phone" ? "email" : "phone");
                setId("");
                setError(null);
              }}
              className="mt-4 w-full text-center text-[13px] font-semibold text-ink-2 underline underline-offset-2"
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
              className="h-12 w-full rounded-md border border-line-strong bg-transparent px-3 text-center text-[20px] font-bold tracking-[0.4em] text-ink outline-none focus:border-ink-2 placeholder:text-[15px] placeholder:font-normal placeholder:tracking-normal placeholder:text-ink-4"
            />
            {error ? <p className="mt-2 text-[13px] text-bad">{error}</p> : null}
            <Button type="submit" size="lg" className="mt-4 w-full" disabled={otp.length < 4} loading={busy}>
              Verify and continue
            </Button>
            <div className="mt-4 flex items-center justify-between text-[13px]">
              <button type="button" className="font-semibold text-ink-2 underline underline-offset-2" onClick={() => setStep("id")}>
                Change {mode === "phone" ? "number" : "email"}
              </button>
              <button type="button" disabled={resendIn > 0 || busy} onClick={() => void send()} className="font-semibold text-ink-2 disabled:text-ink-4">
                {resendIn > 0 ? `Resend in ${resendIn}s` : "Resend code"}
              </button>
            </div>
          </form>
        )}
        <p className="mt-6 text-center text-[11px] leading-relaxed text-ink-4">
          By continuing you agree to our <Link href="/pages/terms-and-conditions" onClick={close} className="underline">Terms</Link> and <Link href="/pages/privacy-policy" onClick={close} className="underline">Privacy policy</Link>.
        </p>
      </div>
    </div>
  );
}
