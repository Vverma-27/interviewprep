import { Pinecone } from "@pinecone-database/pinecone";

const pc = new Pinecone({
  apiKey: process.env.PINECONE_API_KEY!,
});

// index → namespace
const index = pc.index("interview-prep").namespace("questions");

export interface RAGResult {
  id: string;
  score: number;
  question: string;
  metadata: Record<string, any>;
}

function isDuplicate(q: string, history: any[]): boolean {
  const lower = q.toLowerCase();
  return history.some((h) => (h.Q || "").toLowerCase().includes(lower));
}

function buildQueryText(intents: string[]) {
  return intents.join("\n");
}

export async function ragSearch(
  intents: string[],
  history: any[],
  saturatedCategories: string[],
  topics_missing: string[],
  tone: string,
  diversity = true
): Promise<RAGResult[]> {
  console.log("🚀 ~ ragSearch ~ intents:", intents);
  if (!intents.length) return [];

  const queryTextParts = [
    buildQueryText(intents),
    topics_missing.length ? `focus areas ${topics_missing.join(" ")}` : "",
    `tone: ${tone}`,
  ].filter(Boolean);

  const queryText = queryTextParts.join(" ");
  console.log("🚀 ~ ragSearch ~ queryText:", queryText);

  // ✔ REAL SEMANTIC SEARCH CALL (matches your output)
  const response = await index.searchRecords({
    query: {
      topK: 25,
      inputs: { text: queryText },
    },
    fields: [
      "chunk_text",
      "category",
      "panelist_tone",
      "interview_stage",
      "source_institute",
      "candidate_type",
      "difficulty",
      "requires_context",
      "tags",
    ],
  });

  // ✔ YOUR ACTUAL OUTPUT: response.result.hits
  const hits = response.result?.hits ?? [];

  const results: RAGResult[] = hits.map((hit) => ({
    id: hit._id,
    score: hit._score ?? 0,
    //@ts-expect-error because pinecode ts issue
    question: hit.fields?.chunk_text ?? "",
    metadata: hit.fields ?? {},
  }));

  // Filter invalid
  const valid = results.filter((r) => r.question.length > 0);

  // Remove duplicates
  const unique = valid.filter((r) => !isDuplicate(r.question, history));

  // Soft category penalization
  const balanced = unique.sort((a, b) => {
    const aSat = saturatedCategories.includes(a.metadata.category);
    const bSat = saturatedCategories.includes(b.metadata.category);

    if (aSat === bSat) return b.score - a.score;
    return aSat ? 1 : -1;
  });

  // Optional diversity boost
  if (diversity) {
    const seen = new Set<string>();
    return balanced.filter((r) => {
      const c = r.metadata.category;
      if (seen.has(c)) return false;
      seen.add(c);
      return true;
    });
  }

  return balanced.slice(0, 10);
}

export async function ragSearchOpening({ profile, topK = 5 }: any) {
  const profileSummary = `
Candidate background:
Education: ${profile.education?.map((e: any) => e.degree).join(", ") || "NA"}
Work experience: ${
    profile.experience?.length ? "Has work experience" : "Fresher"
  }
`;

  const response = await index.searchRecords({
    query: {
      topK,
      inputs: {
        text: profileSummary,
      },
      filter: {
        $or: [
          { interview_stage: { $eq: "early" } },
          { category: { $eq: "opening" } },
        ],
      },
    },
    fields: [
      "chunk_text",
      "category",
      "panelist_tone",
      "interview_stage",
      "candidate_type",
      "difficulty",
      "tags",
    ],
  });

  /**
   * Pinecone searchRecords response shape:
   * {
   *   result: {
   *     hits: [
   *       { _id, _score, fields: { ... } }
   *     ]
   *   }
   * }
   */
  const hits = response?.result?.hits || [];

  return hits.map((h) => ({
    id: h._id,
    score: h._score,
    //@ts-ignore
    question: h.fields?.chunk_text,
    metadata: h.fields,
  }));
}
