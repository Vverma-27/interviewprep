import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
//@ts-expect-error because im importing directly
import pdf from "pdf-parse/lib/pdf-parse.js";
import { uploadToS3 } from "@/lib/s3";
import { parseDOCXFromS3 } from "@/lib/parseDocx";
import { createLLM } from "@/lib/llm";
import { getResumeParsingPrompt } from "@/lib/featureFlags";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get("file") as File;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    // 1️⃣ Upload to S3
    const s3Key = `${Date.now()}-${file.name}`;
    await uploadToS3(file, s3Key);

    // 2️⃣ Extract text
    let text = "";

    // Convert File to Buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (file.name.endsWith(".pdf")) {
      // Parse PDF using pdf-parse
      const data = await pdf(buffer);
      text = data.text;
    } else if (file.name.endsWith(".docx")) {
      text = await parseDOCXFromS3(buffer);
    } else {
      return NextResponse.json(
        { error: "Unsupported file type" },
        { status: 400 }
      );
    }

    // 3️⃣ Auth
    const supabase = await createClient();

    const { data } = await supabase.auth.getUser();
    if (!data?.user) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const userId = data.user.id;

    // 4️⃣ Prompt
    const { system, user } = await getResumeParsingPrompt();
    const userPrompt = user.replace("{{resume_text}}", text);

    // 5️⃣ LLM
    const llm = createLLM({
      provider: "openai",
      model: "gpt-4o-mini",
    });

    const raw = await llm.generate(system, userPrompt);
    const parsed = JSON.parse(raw);
    console.log(
      "🚀 ~ POST ~ parsed:",
      parsed,
      parsed.bio,
      parsed.extracurriculars,
      parsed.academic_achievements
    );
    const { data: rpcData, error } = await supabase.rpc("save_parsed_resume", {
      p_user_id: userId,
      p_education: parsed.education ?? [],
      p_experience: parsed.experience ?? [],
      p_profiles_misc: {
        skills: parsed.skills ?? [],
        bio: parsed.bio ?? "",
        extracurriculars: parsed.extracurriculars ?? "",
        academic_achievements: parsed.academic_achievements ?? "",
      },
    });
    if (error) {
      console.error("RPC Error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(parsed);
  } catch (err: any) {
    console.error("Resume parse error:", err);
    return NextResponse.json(
      { error: err.message || "Resume parsing failed" },
      { status: 500 }
    );
  }
}
