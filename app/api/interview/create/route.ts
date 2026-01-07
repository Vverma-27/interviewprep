import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createLLM } from "@/lib/llm";
import { getInterviewFirstQuestionPrompt } from "@/lib/featureFlags";
import { ragSearchOpening } from "@/lib/rag"; // 👈 NEW

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const { data: auth } = await supabase.auth.getUser();

    if (!auth?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { mode } = await req.json();
    if (!["focused", "practice"].includes(mode)) {
      return NextResponse.json({ error: "Invalid mode" }, { status: 400 });
    }

    // ---------------------------------
    // FETCH PROFILE
    // ---------------------------------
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

    if (!profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 400 });
    }

    // ---------------------------------
    // 🔹 NEW: RAG FOR OPENING QUESTIONS
    // ---------------------------------
    const openingQuestions = await ragSearchOpening({
      profile,
      topK: 25, // small, tight
    });

    // ---------------------------------
    // LOAD PROMPT
    // ---------------------------------
    const prompt = await getInterviewFirstQuestionPrompt();

    const userPrompt = prompt.user
      .replace("{{profile}}", JSON.stringify(profile, null, 2))
      .replace("{{mode}}", mode)
      .replace(
        "{{retrieved_openings}}",
        JSON.stringify(openingQuestions, null, 2)
      );

    const llm = createLLM({
      provider: "krutrim",
      model: "DeepSeek-R1-Llama-70B",
    });

    const raw = await llm.generate(prompt.system, userPrompt);
    const parsed = JSON.parse(raw);

    // ---------------------------------
    // CREATE INTERVIEW + ROOT QUESTION
    // ---------------------------------
    const { data, error } = await supabase.rpc(
      "create_interview_with_root_question",
      {
        p_user_id: auth.user.id,
        p_mode: mode,
        p_panel: parsed.panel,
        p_panelist_id: parsed.first_question.panelist_id,
        p_question: parsed.first_question.question,
      }
    );

    if (error) throw error;

    return NextResponse.json({
      interview_id: data[0].interview_id,
      panel: parsed.panel,
      first_question: data[0].question,
    });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json(
      { error: err.message || "Failed to create interview" },
      { status: 500 }
    );
  }
}
