"use client";

import { useActionState, useState, useEffect } from "react";
import { Lock, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { loginAction, type LoginState } from "./actions";
import { sendLoginOtpAction, verifyLoginOtpAction, type SendOtpState, type VerifyOtpState } from "./otp-actions";

export function LoginForm({ next }: { next: string }) {
  const [mode, setMode] = useState<"password" | "otp-send" | "otp-verify">("password");
  const [otpEmail, setOtpEmail] = useState("");
  const [countdown, setCountdown] = useState(0);

  const [pwdState, pwdAction, pwdPending] = useActionState<LoginState, FormData>(loginAction, {});
  const [sendState, sendAction, sendPending] = useActionState<SendOtpState, FormData>(sendLoginOtpAction, {});
  const [verifyState, verifyAction, verifyPending] = useActionState<VerifyOtpState, FormData>(verifyLoginOtpAction, {});

  useEffect(() => {
    if (sendState.ok && sendState.email) {
      setOtpEmail(sendState.email);
      setMode("otp-verify");
      setCountdown(600); // 10 minutes
    }
  }, [sendState.ok, sendState.email]);

  useEffect(() => {
    if (countdown <= 0) return;
    const t = setInterval(() => setCountdown((c) => c - 1), 1000);
    return () => clearInterval(t);
  }, [countdown]);

  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  if (mode === "otp-verify") {
    return (
      <form className="mt-8 space-y-5" action={verifyAction}>
        <input type="hidden" name="next" value={next} />
        <input type="hidden" name="email" value={otpEmail} />
        {verifyState.error && <div className="rounded-xl border border-danger/20 bg-danger/10 px-4 py-3 text-sm text-danger">{verifyState.error}</div>}
        {sendState.ok && sendState.message && mode === "otp-verify" && <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{sendState.message}</div>}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-text">Email</label>
          <input value={otpEmail} disabled className="h-11 w-full rounded-xl border border-border bg-bg/60 px-3 text-sm text-muted" />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-text">Login code</label>
          <input name="code" type="text" inputMode="numeric" required placeholder="6-digit code" className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-[var(--ring)]" />
          {countdown > 0 ? (
            <p className="mt-1 text-xs text-muted">Code expires in {fmt(countdown)}</p>
          ) : (
            <p className="mt-1 text-xs text-danger">Code expired. Please request a new one.</p>
          )}
        </div>
        <Button type="submit" className="w-full" disabled={verifyPending || countdown <= 0}>
          <Lock className="h-4 w-4" /> {verifyPending ? "Verifying..." : "Verify & sign in"}
        </Button>
        <form action={sendAction} className="w-full">
          <input type="hidden" name="email" value={otpEmail} />
          <button type="submit" disabled={sendPending} className="w-full text-sm text-primary hover:underline">
            {sendPending ? "Sending..." : "Resend code"}
          </button>
        </form>
        <button type="button" onClick={() => { setMode("password"); setCountdown(0); }} className="w-full text-sm text-primary hover:underline">Back to password login</button>
      </form>
    );
  }

  if (mode === "otp-send") {
    return (
      <form className="mt-8 space-y-5" action={sendAction}>
        <input type="hidden" name="next" value={next} />
        {sendState.error && <div className="rounded-xl border border-danger/20 bg-danger/10 px-4 py-3 text-sm text-danger">{sendState.error}</div>}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-text">Email</label>
          <input name="email" type="email" required placeholder="you@school.edu" className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-[var(--ring)]" />
        </div>
        <Button type="submit" className="w-full" disabled={sendPending}>
          <Mail className="h-4 w-4" /> {sendPending ? "Sending..." : "Send login code"}
        </Button>
        <button type="button" onClick={() => setMode("password")} className="w-full text-sm text-primary hover:underline">Back to password login</button>
      </form>
    );
  }

  return (
    <form className="mt-8 space-y-5" action={pwdAction}>
      <input type="hidden" name="next" value={next} />
      {pwdState.error && <div className="rounded-xl border border-danger/20 bg-danger/10 px-4 py-3 text-sm text-danger" role="alert">{pwdState.error}</div>}
      <div>
        <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-text">Email or username</label>
        <input id="email" name="email" type="text" autoComplete="username" required placeholder="you@school.edu" aria-invalid={!!pwdState.fieldErrors?.email} className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-[var(--ring)]" />
        {pwdState.fieldErrors?.email && <p className="mt-1 text-xs text-danger">{pwdState.fieldErrors.email}</p>}
      </div>
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label htmlFor="password" className="block text-sm font-medium text-text">Password</label>
          <span className="text-xs text-muted">Contact admin for reset</span>
        </div>
        <input id="password" name="password" type="password" autoComplete="current-password" required placeholder="Enter your password" aria-invalid={!!pwdState.fieldErrors?.password} className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-[var(--ring)]" />
        {pwdState.fieldErrors?.password && <p className="mt-1 text-xs text-danger">{pwdState.fieldErrors.password}</p>}
      </div>
      <Button type="submit" className="w-full" disabled={pwdPending}>
        <Lock className="h-4 w-4" /> {pwdPending ? "Signing in..." : "Sign in"}
      </Button>
      <button type="button" onClick={() => setMode("otp-send")} className="w-full text-sm text-primary hover:underline">Sign in with email code</button>
    </form>
  );
}
