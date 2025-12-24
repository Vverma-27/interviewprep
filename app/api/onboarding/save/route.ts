import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const payload = await req.json();
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    if (!data?.user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { data: rpcData, error } = await supabase.rpc("save_onboarding", {
      p_user_id: data.user.id,
      p_educations: payload.educations.map(({ id, ...rest }: any) => rest),
      p_experiences: payload.experiences.map(({ id, ...rest }: any) => rest),
      p_profiles_misc: {
        skills: payload.skills,
        bio: payload.bio,
        extracurriculars: payload.extracurriculars,
        academic_achievements: payload.academicAchievements,
      },
    });

    if (error) {
      console.error("RPC Error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    console.error("Onboarding save error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to save onboarding" },
      { status: 500 }
    );
  }
}
