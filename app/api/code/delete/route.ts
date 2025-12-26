import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: Request) {
  const supabase = await createClient();
  const { code } = await req.json();

  if (!code) {
    return NextResponse.json(
      { success: false, error: "No code provided" },
      { status: 400 }
    );
  }

  // Mark code as used (soft delete)
  const { error } = await supabase
    .from("signup_codes")
    .update({ used: true })
    .eq("code", code);

  if (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true });
}
