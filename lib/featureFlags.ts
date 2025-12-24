import { createClient } from "./supabase/server";

export enum FeatureFlagKey {
  ResumeParsingPrompt = "resume_parsing_prompt",
}

export async function getResumeParsingPrompt() {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("feature_flags")
    .select("value")
    .eq("key", FeatureFlagKey.ResumeParsingPrompt)
    .single();

  if (error || !data) throw new Error("Resume parsing prompt not found.");

  return data.value as { system: string; user: string };
}

export async function getInterviewFirstQuestionPrompt() {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("feature_flags")
    .select("value")
    .eq("key", "interview_first_question_prompt")
    .single();

  if (error || !data) {
    throw new Error("Missing interview_first_question_prompt flag");
  }

  return data.value as {
    system: string;
    user: string;
  };
}
export async function getInterviewAnswerPrompt(
  mode: "focused" | "practice" = "practice"
) {
  const flagName =
    mode === "focused"
      ? "interview_answer_prompt_focused"
      : "interview_answer_prompt";

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("feature_flags")
    .select("value")
    .eq("key", flagName)
    .single();

  if (error || !data) {
    throw new Error(`Missing ${flagName} flag`);
  }

  return data.value as {
    system: string;
    user: string;
  };
}
