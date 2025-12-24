// components/AuthForgotPasswordCard.tsx
"use client";

import React, { useState } from "react";
import AuthCard from "./AuthCard";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

export default function AuthForgotPasswordCard() {
  const supabase = createClient();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/reset-callback`,
      });

      if (error) setError(error.message);
      else setDone(true);
    } catch (err: any) {
      setError(err?.message ?? "Unexpected error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthCard
      title="Reset password"
      subtitle="Forgot password"
      footer={
        <div className="text-left">
          Go back?{" "}
          <a className="text-brand font-medium" href="/auth/login">
            Sign in
          </a>
        </div>
      }
    >
      {done ? (
        <div className="text-sm text-green-600">
          If an account exists we sent a password reset link to your email.
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-neutral-600">
              Email
            </label>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              placeholder="you@example.com"
              className="mt-2 input-base"
            />
          </div>

          {error && <div className="text-sm text-red-600">{error}</div>}

          <div className="pt-3">
            <button type="submit" className="btn-cta w-full" disabled={busy}>
              {busy ? "Sending…" : "Send reset link"}
            </button>
          </div>
        </form>
      )}
    </AuthCard>
  );
}
