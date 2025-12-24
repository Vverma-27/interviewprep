// app/api/onboarding/get/route.ts
import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function GET(req: Request) {
  try {
    const supabase = await createClient();

    const { data: auth } = await supabase.auth.getUser();
    if (!auth?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = auth.user.id;

    const [{ data: misc }, { data: education }, { data: experience }] =
      await Promise.all([
        supabase
          .from("profiles_misc")
          .select("*")
          .eq("user_id", userId)
          .maybeSingle(),
        supabase.from("education").select("*").eq("user_id", userId),
        supabase.from("experience").select("*").eq("user_id", userId),
      ]);

    return NextResponse.json({
      misc,
      education,
      experience,
    });
  } catch (err: any) {
    console.error("Onboarding fetch error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to fetch onboarding data" },
      { status: 500 }
    );
  }
}
