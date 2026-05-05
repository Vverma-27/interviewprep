import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createLLM } from "@/lib/llm";
import {
  getInterviewPlannerPrompt,
  getInterviewExecutorPrompt,
} from "@/lib/featureFlags";
import { ragSearch } from "@/lib/rag"; // You must create this file (stub provided earlier)

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const start = process.hrtime.bigint();

    function logStep(label: string) {
      const now = process.hrtime.bigint();
      const ms = Number(now - start) / 1e6;
      console.log(`[${label}] +${ms.toFixed(2)}ms`);
    }
    const supabase = await createClient();
    const { data: auth } = await supabase.auth.getUser();
    logStep("get user");

    if (!auth?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { interview_id, question_id, answer_text } = await req.json();
    logStep("get int id");
    if (!answer_text?.trim()) {
      return NextResponse.json({ error: "Empty answer" }, { status: 400 });
    }

    // -------------------------------
    // 1. LOAD INTERVIEW SESSION
    // -------------------------------
    const { data: interview } = await supabase
      .from("interview_sessions")
      .select("panel, mode")
      .eq("id", interview_id)
      .single();

    if (!interview) throw new Error("Interview not found");
    const mode = interview.mode as "focused" | "practice";
    logStep("get interview");

    // -------------------------------
    // 2. LOAD USER PROFILE
    // -------------------------------
    const { data: profile } = await supabase
      .from("profiles")
      .select(
        `
        *,
        profiles_misc (*),
        education (*),
        experience (*)
      `,
      )
      .eq("id", auth.user.id)
      .single();

    if (!profile) throw new Error("Profile not found");
    logStep("get profile");

    // -------------------------------
    // 3. LOAD CURRENT QUESTION
    // -------------------------------
    const { data: question } = await supabase
      .from("interview_questions")
      .select("*")
      .eq("id", question_id)
      .single();

    if (!question) throw new Error("Question not found");
    logStep("get question");

    // -------------------------------
    // 4. LOAD HISTORY (via RPC)
    // -------------------------------
    const { data: historyRpcResult } = await supabase.rpc(
      mode === "focused"
        ? "get_question_history_focused"
        : "get_question_history_practice",
      { p_question_id: question_id },
    );

    if (!historyRpcResult) throw new Error("Failed to fetch history");

    const { history, total_question_count } = historyRpcResult;
    logStep("get history");

    // -------------------------------
    // 5. LOAD PLANNER PROMPT
    // -------------------------------
    const plannerPrompt = await getInterviewPlannerPrompt(mode);
    const plannerUserPrompt = plannerPrompt.user
      .replace("{{panel}}", JSON.stringify(interview.panel))
      .replace("{{profile}}", JSON.stringify(profile))
      .replace(
        "{{history}}",
        JSON.stringify(
          history.map((e: { id: string; question: string }) => e.question) ||
            [],
        ),
      )
      .replace("{{question}}", question.question_text)
      .replace("{{answer}}", answer_text)
      .replace("{{question_count}}", total_question_count.toString());
    logStep("get prompts");

    const llm = createLLM({
      provider: "bedrock",
      model: "apac.anthropic.claude-3-5-sonnet-20240620-v1:0",
    });

    const finetunedLLM = createLLM({
      provider: "krutrim",
      model: "DeepSeek-R1-Llama-8B",
    });
    // -------------------------------
    // 6. CALL PLANNER
    // -------------------------------
    const rawPlanner = await llm.generate(
      plannerPrompt.system,
      plannerUserPrompt,
    );
    logStep("generate planner output");
    let planner;
    try {
      planner = JSON.parse(rawPlanner);
    } catch (err) {
      console.error("Planner JSON Parse Error:", rawPlanner);
      throw new Error("Planner returned invalid JSON.");
    }

    // Save feedback regardless of next steps
    console.log("🚀 ~ POST ~ planner:", planner);
    const feedbackShort = planner.feedback?.short || "";
    const feedbackLong = planner.feedback?.long || "";
    const interviewEnded = planner.interview_ended === true;

    // -------------------------------
    // 7. MISCONDUCT EARLY EXIT
    // -------------------------------
    if (interviewEnded) {
      const { error } = await supabase.rpc("handle_answer_and_followups", {
        p_question_id: question_id,
        p_answer: answer_text,
        p_feedback_short: feedbackShort,
        p_feedback_long: feedbackLong,
        p_followups: planner.followups ?? [],
        p_interview_ended: true,
      });

      if (error) throw error;

      return NextResponse.json(planner);
    }
    logStep("save to db");

    // -------------------------------
    // 8. RAG RETRIEVAL
    // -------------------------------
    const intents = planner.conversational_analysis?.next_intent
      ? [planner.conversational_analysis?.next_intent]
      : planner.conversational_analysis?.natural_follow_ups;

    // -------------------------------
    // 9. LOAD EXECUTOR PROMPT
    // -------------------------------
    const executorPrompt = await getInterviewExecutorPrompt(mode);

    let executorUserPrompt = executorPrompt.user
      .replace("{{panel}}", JSON.stringify(interview.panel))
      .replace(
        "{{planner.suggested_hooks}}",
        planner.conversational_analysis.suggested_hooks,
      )
      .replace("{{profile}}", JSON.stringify(profile));
    // .replace(
    //   "{{retrieved}}",
    //   JSON.stringify(retrievedQuestions.map((e) => e.question))
    // );
    logStep("load executor prompt");

    if (mode === "focused")
      executorUserPrompt = executorUserPrompt.replace(
        "{{planner.next_intent}}",
        intents[0],
      );
    else
      executorUserPrompt = executorUserPrompt.replace(
        "{{planner.next_intents}}",
        intents,
      );

    // -------------------------------
    // 10. CALL EXECUTOR
    // -------------------------------
    const rawExecutor = await finetunedLLM.generate(
      executorPrompt.system,
      executorUserPrompt,
    );
    logStep("executor output");
    let executor;
    try {
      executor = JSON.parse(rawExecutor);
      console.log("🚀 ~ POST ~ executor:", executor);
    } catch (err) {
      console.error("Executor JSON Parse Error:", rawExecutor);
      throw new Error("Executor returned invalid JSON.");
    }

    // -------------------------------
    // 11. SAVE FEEDBACK + FOLLOWUP(S)
    // -------------------------------
    const { error } = await supabase.rpc("handle_answer_and_followups", {
      p_question_id: question_id,
      p_answer: answer_text,
      p_feedback_short: feedbackShort,
      p_feedback_long: feedbackLong,
      p_followups: executor.followups,
      p_interview_ended: false,
    });
    logStep("save data");
    if (error) throw error;

    // -------------------------------
    // 12. RETURN OUTPUT
    // -------------------------------
    return NextResponse.json({
      feedback: planner.feedback,
      followups: executor.followups,
      interview_ended: false,
    });
  } catch (err: any) {
    console.error("API ERROR:", err);
    return NextResponse.json(
      { error: err.message || "Failed to process answer" },
      { status: 500 },
    );
  }
}
