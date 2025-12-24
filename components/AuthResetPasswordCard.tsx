// app/(auth)/reset-callback/page.tsx
"use client";

import React, { useEffect, useState } from "react";
import AuthCard from "@/components/AuthCard";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

/**
 * Reset callback page
 *
 * Flow:
 * - Supabase password-reset link redirects here (you passed redirectTo).
 * - The URL may include the session tokens either in the hash (common) or query.
 * - We try to extract access_token & refresh_token and set the session client-side.
 * - If session is present we allow the user to choose a new password (and confirm).
 * - On submit we call supabase.auth.updateUser({ password }) to update password.
 *
 * Note: If no token/session is found we show a friendly message and a "Resend reset email" link (goes to forgot-password).
 */

export default function ResetCallbackPage() {
  const supabase = createClient();
  const router = useRouter();

  const [loadingSession, setLoadingSession] = useState(true);
  const [hasSession, setHasSession] = useState(false);
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  // Helper: parse tokens from URL (hash or query)
  function parseTokensFromUrl() {
    try {
      const url = typeof window !== "undefined" ? window.location.href : "";
      // check hash first (#access_token=...)
      const hashIndex = url.indexOf("#");
      const tokens: Record<string, string> = {};
      if (hashIndex !== -1) {
        const hash = url.substring(hashIndex + 1);
        const params = new URLSearchParams(hash);
        for (const [k, v] of params.entries()) tokens[k] = v;
      } else {
        // fallback to search params (some setups)
        const search =
          typeof window !== "undefined" ? window.location.search : "";
        const params = new URLSearchParams(search);
        for (const [k, v] of params.entries()) tokens[k] = v;
      }
      return tokens;
    } catch (e) {
      return {};
    }
  }

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoadingSession(true);
      setError(null);
      setInfo(null);

      try {
        // 1) Check if there's already a client session
        const sessionResp = await supabase.auth.getSession();
        if (sessionResp && (sessionResp.data?.session ?? null)) {
          if (!mounted) return;
          setHasSession(true);
          setLoadingSession(false);
          return;
        }

        // 2) Try to extract tokens from URL (hash or query)
        const tokens = parseTokensFromUrl();
        const access_token =
          tokens["access_token"] ??
          tokens["access-token"] ??
          tokens["accessToken"];
        const refresh_token =
          tokens["refresh_token"] ??
          tokens["refresh-token"] ??
          tokens["refreshToken"];

        if (access_token) {
          // set session client-side — this will allow updateUser to work
          const setResp = await supabase.auth.setSession({
            access_token,
            refresh_token,
          });
          if (setResp.error) {
            // if setting session fails, we fall back to showing a message
            setError(
              "Unable to set session from the link. Try requesting a new reset link."
            );
            setHasSession(false);
            setLoadingSession(false);
            return;
          }
          // success
          if (!mounted) return;
          setHasSession(!!setResp.data?.session);
          setLoadingSession(false);
          return;
        }

        // 3) no tokens found
        setHasSession(false);
        setLoadingSession(false);
        setInfo(
          "We couldn't detect a valid reset link on this page. If you followed an email, try clicking the link again. Otherwise request a new reset."
        );
      } catch (err: any) {
        console.error(err);
        if (!mounted) return;
        setError("An unexpected error occurred while reading the reset link.");
        setLoadingSession(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [supabase]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== password2) {
      setError("Passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      // update user's password (requires a valid session)
      const { data, error: updateErr } = await supabase.auth.updateUser({
        password,
      });
      if (updateErr) {
        setError(updateErr.message || "Failed to update password.");
      } else {
        setInfo("Password updated — signing you in and redirecting...");
        // small delay to show message
        setTimeout(() => {
          router.push("/dashboard"); // redirect to home/dashboard
        }, 1200);
      }
    } catch (err: any) {
      setError(err?.message ?? "Unexpected error while updating password.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthCard
      title="Set a new password"
      subtitle="Reset password"
      footer={
        <div>
          Remembered?{" "}
          <a className="text-brand font-medium" href="/(auth)/sign-in">
            Sign in
          </a>
        </div>
      }
    >
      {/* Loading / state handling */}
      {loadingSession ? (
        <div className="py-8 text-center text-sm muted">
          Checking reset link…
        </div>
      ) : !hasSession ? (
        <div className="space-y-4">
          <div className="text-sm text-neutral-700">
            {error ? <span className="text-red-600">{error}</span> : info}
          </div>

          <div className="flex gap-2">
            <a
              className="btn-outline"
              href="/(auth)/forgot-password"
              role="button"
            >
              Request new reset link
            </a>

            <a className="btn-brand" href="/(auth)/sign-in">
              Back to sign in
            </a>
          </div>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-neutral-600">
              New password
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-2 input-base"
              placeholder="Choose a strong password"
            />
            <div className="input-hint">
              At least 8 characters — mix letters & numbers.
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-600">
              Confirm new password
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={password2}
              onChange={(e) => setPassword2(e.target.value)}
              className="mt-2 input-base"
              placeholder="Repeat your password"
            />
          </div>

          {error && <div className="text-sm text-red-600">{error}</div>}
          {info && <div className="text-sm text-green-600">{info}</div>}

          <div className="pt-3">
            <button type="submit" className="btn-cta w-full" disabled={busy}>
              {busy ? "Saving…" : "Set new password"}
            </button>
          </div>
        </form>
      )}
    </AuthCard>
  );
}
