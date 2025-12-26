import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: Request) {
  const supabase = await createClient();
  const { code } = await req.json();

  if (!code) {
    return NextResponse.json(
      { verified: false, error: "No code provided" },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("signup_codes")
    .select("*")
    .eq("code", code)
    .eq("used", false)
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { verified: false, error: error.message },
      { status: 500 }
    );
  }

  if (!data) {
    return NextResponse.json(
      { verified: false, error: "Invalid or already used code" },
      { status: 400 }
    );
  }

  return NextResponse.json({ verified: true });
}
