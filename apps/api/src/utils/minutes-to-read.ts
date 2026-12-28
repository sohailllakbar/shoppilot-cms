const wordsInAMinute = 200;

/** How long somebody reads a text. Addresses of photos and links, and HTML tags, are not read. */
export const minutesToRead = (text: string): number => {
  const words = text
    .replace(/<[^>]*>/g, " ")
    .replace(/\]\([^)\s]*\)/g, " ")
    .match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}'’-]*/gu);
  return Math.max(1, Math.round((words?.length ?? 0) / wordsInAMinute));
};
