import { formatDate, t } from "./words";

/** An article as the lists of the API have it: without its text. */
export type JournalArticle = { _id: string; title: string; slug: string; excerpt?: string; photo?: string; topic?: string; author?: string; publishedAt?: string | null; minutes?: number };

export type ArticleCardItem = { id: string; title: string; href: string; photo: string; text: string; topic: string; day: string };

/** The day an article came out, in the shop's own time zone, so the server and every shopper show the same one. */
export const journalDay = (publishedAt: string | null | undefined, timeZone?: string): string => {
  if (!publishedAt || Number.isNaN(Date.parse(publishedAt))) return "";
  const day = { day: "numeric", month: "long", year: "numeric" } as const;
  try {
    return formatDate(publishedAt, { ...day, timeZone: timeZone || "UTC" });
  } catch {
    return formatDate(publishedAt, { ...day, timeZone: "UTC" });
  }
};

export const articleCard = ({ _id, title, slug, excerpt = "", photo = "", topic = "", publishedAt }: JournalArticle, timeZone?: string): ArticleCardItem => ({
  id: _id,
  title,
  href: `/journal/${slug}`,
  photo,
  text: excerpt,
  topic: topic && t(topic),
  day: journalDay(publishedAt, timeZone)
});
