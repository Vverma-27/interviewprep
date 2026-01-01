export async function ragSearch(
  intents: string[],
  history: any[],
  saturated: string[],
  mode: "practice" | "focused"
) {
  // This will eventually call Pinecone
  // For now I give a clean stub

  return {
    top_k: 10,
    query_intents: intents,
    avoid_topics: saturated,
    history_length: history.length,
  };
}
