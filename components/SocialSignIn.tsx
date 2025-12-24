// components/SocialSignIn.tsx
"use client";

import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";

export default function SocialSignIn() {
  const supabase = createClient();

  async function signInWith(provider: "google" | "github") {
    await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/`,
      },
    });
  }

  return (
    <div className="flex gap-2">
      <Button onClick={() => signInWith("google")} className="border">
        Continue with Google
      </Button>
      <Button onClick={() => signInWith("github")} className="border">
        GitHub
      </Button>
    </div>
  );
}
