/** The first article stands large above the others, which fill rows of two and three. */
export const articlesOnPage = 25;

/** What the journal asks the API for: "/journal?topic=Care&page=2". */
export const journalListPath = (search: string) => {
  const wanted = new URLSearchParams(search);
  const page = Math.min(1000, Math.max(1, Math.floor(Number(wanted.get("page"))) || 1));
  const topic = (wanted.get("topic") ?? "").trim().slice(0, 40);
  return `/api/articles?limit=${articlesOnPage}&page=${page}${topic ? `&topic=${encodeURIComponent(topic)}` : ""}`;
};
