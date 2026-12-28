/**
 * The number after the highest one in use, such as PAY-2026-000042. Counting documents instead
 * would hand out a number that is already taken as soon as one has been deleted.
 */
export const nextDocumentNumber = async (prefix: string, findLatest: (pattern: RegExp) => PromiseLike<string | null | undefined>) => {
  const base = `${prefix}-${new Date().getFullYear()}-`;
  const latest = await findLatest(new RegExp(`^${base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\d{6}$`));
  return `${base}${String((latest ? Number(latest.slice(base.length)) : 0) + 1).padStart(6, "0")}`;
};

const mostTries = 12;
const isTaken = (error: unknown, field: string) => {
  const { code, keyPattern } = (error ?? {}) as { code?: number; keyPattern?: object };
  return code === 11000 && Boolean(keyPattern && field in keyPattern);
};

/**
 * Saves a document under a number of its own. Two people who save at the same moment both see the same
 * highest number, so the second one takes the next. A number that somebody typed is never changed.
 */
export const saveWithNumber = async <Saved>(field: string, typed: string | undefined, next: () => Promise<string>, save: (number: string) => Promise<Saved>) => {
  for (let tries = 1; ; tries += 1) {
    try {
      return await save(typed ?? (await next()));
    } catch (error) {
      if (typed || tries === mostTries || !isTaken(error, field)) throw error;
      // A short wait of a different length each, so many at once do not keep running into each other.
      await new Promise((resolve) => setTimeout(resolve, Math.random() * 40 * tries));
    }
  }
};
