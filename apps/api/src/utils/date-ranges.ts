import { startOfDayInTimeZone, startOfMonthInTimeZone } from "./timezone.js";

/**
 * KPI date ranges, each paired with a "comparison" range for a like-for-like
 * delta. All ranges are half-open [from, to) in real UTC instants, computed
 * from the store's own timezone (not the server's) via timezone.ts.
 *
 * Comparison semantics (documented because "vs what?" is exactly the kind of
 * thing that goes silently wrong otherwise):
 *  - Every range that holds today is compared with the earlier days up to
 *    the *same time of day*. At nine in the morning, a whole earlier day
 *    would make every shop look bad.
 *  - today: compared to yesterday until this time.
 *  - yesterday: compared to the whole day before it.
 *  - last_7_days / last_30_days: today and the 6 / 29 days before it. An
 *    owner who got an order this morning expects to see it here. Compared
 *    to the same days one window earlier, so the weekdays match.
 *  - month_to_date: the 1st of this month through today, compared to the
 *    same days and time of last month, not to the whole of it.
 *  - last_month: the full previous calendar month, compared to the full
 *    month before that.
 *  - custom: whatever [from, to) the caller supplies, compared to the
 *    immediately preceding period of equal length.
 */
export const analyticsRangeKeys = ["today", "yesterday", "last_7_days", "last_30_days", "month_to_date", "last_month", "custom"] as const;

export type AnalyticsRangeKey = (typeof analyticsRangeKeys)[number];

export type DateRange = { from: Date; to: Date };

export type RangeWithComparison = {
  current: DateRange;
  previous: DateRange;
};

export const DAY_MS = 24 * 60 * 60 * 1000;
const addDays = (date: Date, days: number) => new Date(date.getTime() + days * DAY_MS);

export const resolveAnalyticsRange = (key: AnalyticsRangeKey, timeZone: string, custom?: DateRange): RangeWithComparison => {
  const now = new Date();
  const todayStart = startOfDayInTimeZone(now, timeZone);
  const tomorrowStart = addDays(todayStart, 1);

  switch (key) {
    case "today":
      return {
        current: { from: todayStart, to: tomorrowStart },
        previous: { from: addDays(todayStart, -1), to: addDays(now, -1) }
      };

    case "yesterday":
      return {
        current: { from: addDays(todayStart, -1), to: todayStart },
        previous: { from: addDays(todayStart, -2), to: addDays(todayStart, -1) }
      };

    case "last_7_days":
      return {
        current: { from: addDays(todayStart, -6), to: tomorrowStart },
        previous: { from: addDays(todayStart, -13), to: addDays(now, -7) }
      };

    case "last_30_days":
      return {
        current: { from: addDays(todayStart, -29), to: tomorrowStart },
        previous: { from: addDays(todayStart, -59), to: addDays(now, -30) }
      };

    case "month_to_date": {
      const monthStart = startOfMonthInTimeZone(now, timeZone);
      // The month before this one, found by stepping into the middle of the
      // previous month and taking its own start — safe against variable
      // month lengths (e.g. asking for "day 31 of February").
      const previousMonthStart = startOfMonthInTimeZone(addDays(monthStart, -15), timeZone);

      return {
        current: { from: monthStart, to: tomorrowStart },
        // On the 31st, last month may be shorter: it never reaches into this month.
        previous: { from: previousMonthStart, to: new Date(Math.min(previousMonthStart.getTime() + (now.getTime() - monthStart.getTime()), monthStart.getTime())) }
      };
    }

    case "last_month": {
      const thisMonthStart = startOfMonthInTimeZone(now, timeZone);
      const lastMonthStart = startOfMonthInTimeZone(addDays(thisMonthStart, -15), timeZone);
      const twoMonthsAgoStart = startOfMonthInTimeZone(addDays(lastMonthStart, -15), timeZone);

      return {
        current: { from: lastMonthStart, to: thisMonthStart },
        previous: { from: twoMonthsAgoStart, to: lastMonthStart }
      };
    }

    case "custom": {
      if (!custom) {
        throw new Error("resolveAnalyticsRange: custom range requires from/to");
      }

      const lengthMs = custom.to.getTime() - custom.from.getTime();

      return {
        current: custom,
        previous: { from: new Date(custom.from.getTime() - lengthMs), to: custom.from }
      };
    }
  }
};
