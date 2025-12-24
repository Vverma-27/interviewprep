import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient();
  const { id } = await params; // Await params here

  const { data: auth } = await supabase.auth.getUser();
  if (!auth?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Verify ownership + get panelists
  const { data: interview, error: interviewError } = await supabase
    .from("interview_sessions")
    .select("id, panel, mode")
    .eq("id", id) // Use the awaited id
    .eq("user_id", auth.user.id)
    .single();
  if (interviewError || !interview) {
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
    `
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
