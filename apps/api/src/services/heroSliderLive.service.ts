import { toLocalDateInput } from "../utils/timezone.js";
import { getStoreTimeZone } from "./settings.service.js";

/**
 * The published slider as visitors should see it today: slides outside their own
 * dates are dropped, judged on the store's calendar day (not the server's or the
 * visitor's). Anything that isn't a slider config is returned untouched.
 */
export const liveSliderForToday = async (published: unknown, now: Date = new Date()): Promise<unknown> => {
  const config = published as { slides?: Array<{ startDate?: string | null; endDate?: string | null }> } | null;
  if (!config || !Array.isArray(config.slides) || !config.slides.some((slide) => slide.startDate || slide.endDate)) return published;
  const today = toLocalDateInput(now, await getStoreTimeZone());
  if (!today) return published;
  return {
    ...config,
    slides: config.slides.filter((slide) => (!slide.startDate || today >= slide.startDate) && (!slide.endDate || today <= slide.endDate))
  };
};
