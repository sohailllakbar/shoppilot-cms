import { resolveScheduleBoundary } from "../utils/timezone.js";
import { getStoreTimeZone } from "./settings.service.js";

type Period = { startDate?: Date | null; endDate?: Date | null };

/**
 * A date chosen in the admin means a whole day in the store's own time zone: from the first minute of
 * the first day to the last minute of the last one. Kept as it arrives, it means midnight in London,
 * and a coupon "until 31 December" would stop at 5 in the morning in Pakistan.
 */
export const withStoreDays = async <T extends Period>(input: T): Promise<T> => {
  if (!input.startDate && !input.endDate) return input;
  const timeZone = await getStoreTimeZone();

  return {
    ...input,
    ...(input.startDate ? { startDate: resolveScheduleBoundary(input.startDate, "start", timeZone) } : {}),
    ...(input.endDate ? { endDate: resolveScheduleBoundary(input.endDate, "end", timeZone) } : {})
  };
};
