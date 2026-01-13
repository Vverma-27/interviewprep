import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

/* ---------------------------------
   STATIC POOLS
---------------------------------- */

const OPENING_QUESTIONS = [
  "Tell me about yourself.",
  "Tell me something about yourself that is not mentioned in your application form.",
];

const PANELIST_NAMES = [
  "Anil Mehra",
  "Rohit Saxena",
  "Vikram Iyer",
  "Sandeep Kulkarni",
  "Amitabh Verma",
  "Rajiv Malhotra",
  "Kunal Chatterjee",
  "Arvind Narayanan",
  "Suresh Ranganathan",
  "Nitin Bansal",
  "Prakash Menon",
  "Siddharth Kapoor",
  "Harsh Vardhan",
  "Deepak Aggarwal",
  "Manoj Tripathi",
  "Abhishek Banerjee",
  "Rakesh Jain",
  "Vivek Srivastava",
  "Alok Gupta",
  "Puneet Khanna",
  "Shailesh Patil",
  "Sunil Deshpande",
  "Gaurav Goel",
  "Ajay Sinha",
  "Rituraj Mishra",
  "Sameer Nair",
  "Mahesh Rao",
  "Ashwin Krishnan",
  "Pranav Dutta",
  "Anupam Bose",
];

const COLLEGES = ["IIMA", "IIMB", "IIMC", "ISB", "FMS", "XLRI"];
const COMPANIES = [
  "ex-BCG",
  "ex-McKinsey",
  "ex-Bain",
  "ex-HUL",
  "ex-Tata",
  "ex-Infosys",
];
const TONES = [
  "supportive",
  "neutral",
  "probing",
  "challenging",
  "skeptical",
] as const;

/* ---------------------------------
   HELPERS
---------------------------------- */

function randomInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function pickUnique<T>(arr: T[], used: Set<T>): T {
  const available = arr.filter((x) => !used.has(x));
  const choice = pickRandom(available);
  used.add(choice);
  return choice;
}

/* ---------------------------------
   PANEL GENERATION
---------------------------------- */

function generatePanel() {
  const panelSize = randomInt(2, 3);

  const usedNames = new Set<string>();
  const panel = [];

  for (let i = 0; i < panelSize; i++) {
    const name = pickUnique(PANELIST_NAMES, usedNames);
    const college = pickRandom(COLLEGES);
    const company = pickRandom(COMPANIES);
    const age = randomInt(32, 55);
    const tone = pickRandom([...TONES]);

    panel.push({
      id: `panelist_${i + 1}`,
      name,
      label: `${college} | ${company} | ${age}`,
      tone,
    });
  }

  return panel;
}

/* ---------------------------------
   ROUTE
---------------------------------- */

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

    /* ---------------------------------
       FETCH PROFILE (still needed for auth consistency)
    ---------------------------------- */

    const { data: profile } = await supabase
      .from("profiles")
      .select("id")
      .eq("id", auth.user.id)
      .single();

    if (!profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 400 });
    }

    /* ---------------------------------
       CODE-SIDE INTERVIEW LOGIC
    ---------------------------------- */

    const panel = generatePanel();

    const openingQuestion = pickRandom(OPENING_QUESTIONS);

    const firstPanelist = panel[0];

    /* ---------------------------------
       CREATE INTERVIEW + ROOT QUESTION
    ---------------------------------- */

    const { data, error } = await supabase.rpc(
      "create_interview_with_root_question",
      {
        p_user_id: auth.user.id,
        p_mode: mode,
        p_panel: panel,
        p_panelist_id: firstPanelist.id,
        p_question: openingQuestion,
      }
    );

    if (error) throw error;

    return NextResponse.json({
      interview_id: data[0].interview_id,
      panel,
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
