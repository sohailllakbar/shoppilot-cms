/**
 * The number after the highest one in use, such as PAY-2026-000042. Counting documents instead
 * would hand out a number that is already taken as soon as one has been deleted.
 */
export const nextDocumentNumber = async (prefix: string, findLatest: (pattern: RegExp) => PromiseLike<string | null | undefined>) => {
  const base = `${prefix}-${new Date().getFullYear()}-`;
  const latest = await findLatest(new RegExp(`^${base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\d{6}$`));
  return `${base}${String((latest ? Number(latest.slice(base.length)) : 0) + 1).padStart(6, "0")}`;
};
