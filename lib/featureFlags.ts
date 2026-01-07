import { createClient } from "./supabase/server";

export enum FeatureFlagKey {
  ResumeParsingPrompt = "resume_parsing_prompt",
  InterviewPlannerFocused = "interview_planner_prompt_focused",
  InterviewExecutorFocused = "interview_executor_prompt_focused",
  InterviewPlannerPractice = "interview_planner_prompt_practice",
  InterviewExecutorPractice = "interview_executor_prompt_practice",
  InterviewFirstQuestionPrompt = "interview_first_question_prompt",
}

// Utility for loading any JSON prompt flag
async function loadPrompt(key: string) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("feature_flags")
    .select("value")
    .eq("key", key)
    .single();

  if (error || !data) {
    throw new Error(`Missing feature flag: ${key}`);
  }

  return data.value as { system: string; user: string };
}

export async function getInterviewFirstQuestionPrompt() {
  return loadPrompt(FeatureFlagKey.InterviewFirstQuestionPrompt);
}

// RAW existing function
export async function getResumeParsingPrompt() {
  return loadPrompt(FeatureFlagKey.ResumeParsingPrompt);
}

// ------------ NEW FUNCTIONS ------------

export async function getInterviewPlannerPrompt(mode: "focused" | "practice") {
  const flag =
    mode === "focused"
      ? FeatureFlagKey.InterviewPlannerFocused
      : FeatureFlagKey.InterviewPlannerPractice;

  return loadPrompt(flag);
}

export async function getInterviewExecutorPrompt(mode: "focused" | "practice") {
  const flag =
    mode === "focused"
      ? FeatureFlagKey.InterviewExecutorFocused
      : FeatureFlagKey.InterviewExecutorPractice;

  return loadPrompt(flag);
}
