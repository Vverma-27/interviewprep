import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const authHeader = req.headers.get("authorization");
  if (!authHeader || authHeader !== `Bearer ${process.env.ADMIN_SECRET}`) {
    return NextResponse.json(
      { success: false, error: "Unauthorized" },
      { status: 401 },
    );
  }
  const supabase = createAdminClient();
  const { id } = await params; // Await params here

  // Verify ownership + get panelists
  const { data: interview, error: interviewError } = await supabase
    .from("interview_sessions")
    .select("id, panel, mode")
    .eq("id", id) // Use the awaited id
    .single();
  console.log("🚀 ~ GET ~ interviewError:", interviewError);
  if (interviewError) {
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
  if (!interview) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const { data: rows, error } = await supabase
    .from("interview_questions")
    .select(
      `
      id,
      parent_id,
      panelist_id,
      question_text,
      is_final_message,
      interview_answers (
        answer_text,
        feedback_short,
        feedback_long
      )
    `,
    )
    .eq("interview_id", id) // Use the awaited id
    .order("created_at");

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    interview,
    questions: rows.map((r) => ({ ...r, interview_ended: r.is_final_message })),
  });
}
