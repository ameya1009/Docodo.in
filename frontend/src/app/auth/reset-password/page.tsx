"use client";

import { useState, useTransition, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Lock, ArrowRight, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { resetPasswordAction } from "@/lib/actions/auth";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const email = searchParams.get("email") || "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    startTransition(async () => {
      const result = await resetPasswordAction(token, email, password);
      if (result.error) {
        setError(result.error);
      } else {
        setSuccess(true);
      }
    });
  };

  if (!token || !email) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-void)] p-4 text-white">
        <div className="max-w-md w-full bg-[var(--bg-surface)] rounded-3xl border border-[var(--border-default)] p-8 text-center shadow-2xl space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-red-500/10 text-red-400 flex items-center justify-center mx-auto border border-red-500/20">
            <AlertCircle size={28} />
          </div>
          <h1 className="text-2xl font-black font-display tracking-tight text-white">Invalid Reset Link</h1>
          <p className="text-[var(--text-secondary)] text-sm leading-relaxed">
            This password reset link is missing required security tokens or has expired. Please request a fresh reset link.
          </p>
          <div className="pt-2">
            <Link
              href="/auth/forgot"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-white text-black font-bold text-xs rounded-xl hover:bg-zinc-100 shadow-[0_0_20px_rgba(255,255,255,0.2)] transition-all"
            >
              Request New Link <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-void)] p-4 text-white">
        <div className="max-w-md w-full bg-[var(--bg-surface)] rounded-3xl border border-emerald-500/40 p-8 text-center shadow-2xl space-y-4">
          <div className="w-16 h-16 bg-emerald-500/10 text-emerald-400 rounded-full flex items-center justify-center mx-auto border border-emerald-500/25 shadow-[0_0_20px_rgba(16,185,129,0.2)]">
            <CheckCircle2 size={32} />
          </div>
          <h1 className="text-2xl font-black font-display tracking-tight text-white">Password Updated!</h1>
          <p className="text-[var(--text-secondary)] text-sm leading-relaxed">
            Your clinical practice account password has been updated securely. You can now sign in to your dashboard.
          </p>
          <div className="pt-2">
            <Link
              href="/auth/login"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-white text-black font-bold text-xs rounded-xl hover:bg-zinc-100 shadow-[0_0_20px_rgba(255,255,255,0.2)] transition-all"
            >
              Sign In to Practice <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg-void)] p-4 text-white">
      <div className="max-w-md w-full bg-[var(--bg-surface)] rounded-3xl border border-[var(--border-default)] p-8 shadow-2xl">
        <div className="mb-6 text-center">
          <Link href="/" className="inline-flex items-center gap-2 mb-4">
            <span className="text-2xl font-black text-white font-display">Docodo</span>
          </Link>
          <h1 className="text-2xl font-black font-display tracking-tight text-white mb-1">Set New Password</h1>
          <p className="text-[var(--text-secondary)] text-xs font-mono">
            Resetting credentials for <strong className="text-white">{email}</strong>
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider">
              New Password
            </label>
            <div className="relative">
              <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                id="password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full pl-10 pr-4 py-3 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl text-white placeholder:text-[var(--text-muted)] text-sm focus:outline-none focus:border-emerald-500/50 transition-all"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider">
              Confirm New Password
            </label>
            <div className="relative">
              <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                id="confirm"
                type="password"
                required
                minLength={8}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Repeat your new password"
                className="w-full pl-10 pr-4 py-3 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl text-white placeholder:text-[var(--text-muted)] text-sm focus:outline-none focus:border-emerald-500/50 transition-all"
              />
            </div>
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 text-xs text-red-400 flex items-start gap-2">
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isPending}
            className="w-full py-3.5 bg-white text-black font-bold text-xs rounded-xl hover:bg-zinc-100 transition-all shadow-[0_0_20px_rgba(255,255,255,0.2)] disabled:opacity-60 flex items-center justify-center gap-2 mt-4"
          >
            {isPending ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Updating Password...
              </>
            ) : (
              <>
                Update Practice Password <ArrowRight size={14} />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-void)]">
        <div className="text-[var(--text-muted)] text-sm font-mono">Loading authentication portal...</div>
      </div>
    }>
      <ResetPasswordForm />
    </Suspense>
  );
}
