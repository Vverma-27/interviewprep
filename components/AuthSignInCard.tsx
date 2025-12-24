// components/AuthSignInCard.tsx
"use client";

import React, { useState } from "react";
import AuthCard from "./AuthCard";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

export default function AuthSignInCard() {
  const supabase = createClient();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) {
        setError(error.message);
      } else {
        router.push("/dashboard");
      }
    } catch (err: any) {
      setError(err?.message ?? "Unexpected error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthCard
      title="Sign in"
      subtitle="Welcome back"
      footer={
        <div>
          Need an account?{" "}
          <a className="text-brand font-medium" href="/auth/signup">
            Sign up
          </a>
        </div>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-neutral-600">
            Email
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-2 input-base"
            placeholder="you@example.com"
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label className="block text-sm font-medium text-neutral-600">
              Password
            </label>
            <a href="/auth/forgot-password" className="text-xs text-brand">
              Forgot Password?
            </a>
          </div>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-2 input-base"
            placeholder="Your password"
          />
        </div>

        {error && <div className="text-sm text-red-600">{error}</div>}

        <div className="pt-3">
          <button type="submit" className="btn-cta w-full" aria-disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </div>
      </form>
    </AuthCard>
  );
}
