import { useEffect, useState } from "react";
import { t } from "../words";
import type { HeroPromoParts } from "./promo";

type Remaining = { days: number; hours: number; minutes: number; seconds: number; ended: boolean };

export const remainingUntil = (endsAt: string, now: number): Remaining => {
  const diff = Math.max(0, Date.parse(endsAt) - now);
  const total = Math.floor(diff / 1000);
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
    ended: diff === 0
  };
};

const two = (value: number) => String(value).padStart(2, "0");

/**
 * Live countdown shared by every hero layout (`prefix` is the layout's class
 * prefix). It re-renders once a second but is only mounted when the merchant
 * turned it on and picked an end time. `aria-live` stays off: a ticking region
 * would be read out every second. The store's server draws it too, a moment
 * before the browser does, so the two may differ by a second.
 */
export function HeroCountdown({ countdown, prefix = "toi" }: { countdown: HeroPromoParts["countdown"]; prefix?: string }) {
  const endsAt = countdown.endsAt;
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!endsAt) return undefined;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [endsAt]);

  if (!countdown.enabled || !endsAt) return null;
  const left = remainingUntil(endsAt, now);
  if (left.ended && countdown.hideWhenEnded) return null;

  const parts: Array<[string, string]> = [
    [String(left.days), t("days")],
    [two(left.hours), t("hrs")],
    [two(left.minutes), t("min")],
    [two(left.seconds), t("sec")]
  ];
  const spoken = t("{days} days {hours} hours {minutes} minutes", { days: left.days, hours: left.hours, minutes: left.minutes });

  return (
    <div className={`${prefix}__countdown ${prefix}__countdown--${countdown.style}`} role="timer" aria-label={`${countdown.label} ${spoken}`} suppressHydrationWarning>
      {countdown.label.trim() ? <span className={`${prefix}__countdown-label`}>{countdown.label}</span> : null}
      <span className={`${prefix}__countdown-units`} aria-hidden="true">
        {parts.map(([value, unit]) => (
          <span key={unit} className={`${prefix}__countdown-unit`}>
            <strong suppressHydrationWarning>{value}</strong>
            <small>{unit}</small>
          </span>
        ))}
      </span>
    </div>
  );
}
