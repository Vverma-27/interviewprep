// components/AuthSignUpCard.tsx
"use client";

import React, { useState } from "react";
import AuthCard from "./AuthCard";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

export default function AuthSignUpCard() {
  const supabase = createClient();
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [signupCode, setSignupCode] = useState("");
  const codeIsValid = signupCode.trim().length > 0;
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Simple validations
  const nameIsValid = fullName.trim().length >= 2;
  const phoneIsValid = phone.trim().length >= 6; // light validation, allow intl
  const passwordIsValid = password.length >= 8;
  const emailIsValid = /\S+@\S+\.\S+/.test(email);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (!nameIsValid) {
      setError("Please enter your full name (at least 2 characters).");
      return;
    }
    if (!phoneIsValid) {
      setError("Please enter a valid phone number.");
      return;
    }
    if (!emailIsValid) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!passwordIsValid) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (!signupCode.trim()) {
      setError("Signup Code is required.");
      return;
    }

    setBusy(true);
    if (!codeIsValid) {
      setError("Please enter your signup code.");
      return;
    }

    try {
      const verifyRes = await fetch("/api/code/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: signupCode.trim() }),
      });

      const verifyJson = await verifyRes.json();

      if (!verifyRes.ok || !verifyJson.verified) {
        setError("Invalid or expired signup code.");
        setBusy(false);
        return;
      }
    } catch (err) {
      setError("Could not verify signup code.");
      setBusy(false);
      return;
    }

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            phone: phone,
          },
          // redirect user after they verify their email
          emailRedirectTo: `${window.location.origin}/onboarding`,
        },
      });

      if (error) {
        setError(error.message);
      } else {
        if (data.user?.role !== "authenticated") {
          setError("User already exists, please login.");
        } else
          setMessage(
            "Account created. Check your email for a verification link — open it to complete setup."
          );
        await fetch("/api/code/delete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: signupCode }),
        });
      }
    } catch (err: any) {
      setError(err?.message ?? "Unexpected error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthCard
      title="Sign up"
      subtitle="Create account"
      footer={
        <div>
          Already have an account?{" "}
          <a className="text-brand font-medium" href="/(auth)/sign-in">
            Sign in
          </a>
        </div>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-neutral-600">
            Full name
          </label>
          <input
            className="mt-2 input-base"
            placeholder="Your name"
            value={fullName}
            required
            onChange={(e) => setFullName(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-neutral-600">
            Phone
          </label>
          <input
            className="mt-2 input-base"
            placeholder="+91 98765 43210"
            value={phone}
            required
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-neutral-600">
            Signup code
          </label>
          <input
            className="mt-2 input-base"
            placeholder="Enter your invite code"
            value={signupCode}
            required
            onChange={(e) => setSignupCode(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-neutral-600">
            Email
          </label>
          <input
            type="email"
            className="mt-2 input-base"
            placeholder="you@example.com"
            value={email}
            required
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-neutral-600">
            Password
          </label>
          <input
            type="password"
            className="mt-2 input-base"
            placeholder="Choose a password"
            value={password}
            required
            minLength={8}
            onChange={(e) => setPassword(e.target.value)}
          />
          <div className="input-hint">
            Use at least 8 characters — mix letters & numbers.
          </div>
        </div>

        {error && <div className="text-sm text-red-600">{error}</div>}
        {message && <div className="text-sm text-green-600">{message}</div>}

        <div className="pt-3 flex gap-3">
          <button type="submit" className="btn-cta flex-1" disabled={busy}>
            {busy ? "Creating…" : "Sign up"}
          </button>
        </div>
      </form>
    </AuthCard>
  );
}
