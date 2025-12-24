import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const { audio } = await req.json();

    if (!audio) {
      return NextResponse.json({ error: "No audio received" }, { status: 400 });
    }

    const res = await fetch(
      "https://cloud.olakrutrim.com/v1/generations/audio/dhawni",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.KRUTRIM_API_KEY}`,
        },
        body: JSON.stringify({
          modelName: "dhwani",
          audio_base64: audio, // base64 wav/webm
          task_type: "s2tt_hi_eng", // English STT (not Kannada)
        }),
      }
    );
    const data = await res.json();
    console.log("🚀 ~ POST ~ data:", data);

    return NextResponse.json({
      text: data?.output ?? "",
    });
  } catch (err: any) {
    console.error("STT error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
