import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createLLM } from "@/lib/llm";
import { getInterviewAnswerPrompt } from "@/lib/featureFlags";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const { data: auth } = await supabase.auth.getUser();

    if (!auth?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { interview_id, question_id, answer_text } = await req.json();
    if (!answer_text?.trim()) {
      return NextResponse.json({ error: "Empty answer" }, { status: 400 });
    }

    // Fetch interview + panel
    const { data: interview } = await supabase
      .from("interview_sessions")
      .select("panel, mode")
      .eq("id", interview_id)
      .single();

    if (!interview) throw new Error("Interview not found");

    // Fetch profile
    const { data: profile } = await supabase
      .from("profiles")
      .select(
        `
        *,
        profiles_misc (*),
        education (*),
        experience (*)
      `
      )
      .eq("id", auth.user.id)
      .single();

    // Fetch question
    const { data: question } = await supabase
      .from("interview_questions")
      .select("*")
      .eq("id", question_id)
      .single();

    // Fetch history
    const { data: historyRpcResult } = await supabase.rpc(
      interview.mode === "focused"
        ? "get_question_history_focused"
        : "get_question_history_practice",
      {
        p_question_id: question_id,
      }
    );
    if (!historyRpcResult) {
      throw new Error("Failed to fetch history");
    }

    const { history, total_question_count } = historyRpcResult;

    // Prompt
    const prompt =
      interview.mode === "focused"
        ? await getInterviewAnswerPrompt("focused")
        : await getInterviewAnswerPrompt("practice");

    const userPrompt = prompt.user
      .replace("{{panel}}", JSON.stringify(interview.panel))
      .replace("{{profile}}", JSON.stringify(profile))
      .replace("{{history}}", JSON.stringify(history || []))
      .replace("{{question}}", question.question_text)
      .replace("{{question_count}}", total_question_count.toString())
      .replace("{{answer}}", answer_text);

    const llm = createLLM({
      provider: "krutrim",
      model: "DeepSeek-R1-Llama-70B",
    });

    const raw = await llm.generate(prompt.system, userPrompt);
    const parsed = JSON.parse(raw);

    // Transaction
    const { error } = await supabase.rpc("handle_answer_and_followups", {
      p_question_id: question_id,
      p_answer: answer_text,
      p_feedback_short: parsed.feedback.short,
      p_feedback_long: parsed.feedback.long,
      p_followups: parsed.followups,
      p_interview_ended: parsed.interview_ended,
    });

    if (error) throw error;

    return NextResponse.json(parsed);
  } catch (err: any) {
    console.error(err);
    return NextResponse.json(
      { error: err.message || "Failed to process answer" },
      { status: 500 }
    );
  }
}
