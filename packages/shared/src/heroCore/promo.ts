import { t } from "../words";
import { readColor } from "./colors";
import { asRecord, readBoolean, readEnum, readString } from "./read";

/**
 * The sale toolkit pieces any hero layout can show inside its words: a badge, a
 * live countdown and a row of reassurances. Shared so every layout validates,
 * styles and renders them identically — a layout adds only where they sit.
 */
export type HeroBadgeStyle = "solid" | "outline";
export type HeroCountdownStyle = "boxes" | "inline";

export type HeroPromoParts = {
  badge: { enabled: boolean; text: string; style: HeroBadgeStyle; background: string; color: string };
  countdown: {
    enabled: boolean;
    /** UTC instant (ISO 8601, `Z`), or null until the merchant picks one. */
    endsAt: string | null;
    label: string;
    style: HeroCountdownStyle;
    hideWhenEnded: boolean;
  };
  trust: { enabled: boolean; items: string[] };
};

export const defaultPromoParts = (): HeroPromoParts => ({
  badge: { enabled: false, text: t("SALE"), style: "solid", background: "#e11d48", color: "#ffffff" },
  countdown: { enabled: false, endsAt: null, label: t("Ends in"), style: "boxes", hideWhenEnded: true },
  trust: { enabled: false, items: [t("Free delivery"), t("Easy returns"), t("Secure checkout")] }
});

export const readInstant = (value: unknown): string | null => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/.test(value)) return null;
  return Number.isNaN(Date.parse(value)) ? null : value;
};

/** Reads whatever is stored into a valid set of promo parts, filling gaps from `fallback`. */
export const readPromoParts = (value: unknown, fallback: HeroPromoParts = defaultPromoParts()): HeroPromoParts => {
  const promo = asRecord(value);
  const badge = asRecord(promo.badge);
  const countdown = asRecord(promo.countdown);
  const trust = asRecord(promo.trust);
  return {
    badge: {
      enabled: readBoolean(badge.enabled, fallback.badge.enabled),
      text: readString(badge.text, 24, fallback.badge.text),
      style: readEnum(badge.style, ["solid", "outline"] as const, fallback.badge.style),
      background: readColor(badge.background, fallback.badge.background),
      color: readColor(badge.color, fallback.badge.color)
    },
    countdown: {
      enabled: readBoolean(countdown.enabled, fallback.countdown.enabled),
      endsAt: readInstant(countdown.endsAt),
      label: readString(countdown.label, 40, fallback.countdown.label),
      style: readEnum(countdown.style, ["boxes", "inline"] as const, fallback.countdown.style),
      hideWhenEnded: readBoolean(countdown.hideWhenEnded, fallback.countdown.hideWhenEnded)
    },
    trust: {
      enabled: readBoolean(trust.enabled, fallback.trust.enabled),
      items: Array.isArray(trust.items) ? trust.items.map((item) => readString(item, 40, "").trim()).filter(Boolean).slice(0, 4) : fallback.trust.items
    }
  };
};

/** Static rules for the promo pieces, in a layout's own class prefix (`toi`, `spl`). */
export const promoBaseCss = (p: string): string =>
  `.${p}__badge{display:inline-block;width:fit-content;max-width:100%;padding:.4em .9em;border-radius:999px;font-size:12px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;line-height:1.2;border:1.5px solid transparent}` +
  `.${p}__countdown{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px}` +
  `.${p}__countdown-label{font-size:13px;font-weight:700;letter-spacing:.12em;text-transform:uppercase}` +
  `.${p}__countdown-units{display:inline-flex;gap:8px}` +
  `.${p}__countdown-unit{display:inline-flex;flex-direction:column;align-items:center;min-width:3.2em;line-height:1.1}` +
  `.${p}__countdown-unit strong{font-size:1.6rem;font-weight:800;font-variant-numeric:tabular-nums}` +
  `.${p}__countdown-unit small{font-size:10px;letter-spacing:.14em;text-transform:uppercase;opacity:.8}` +
  `.${p}__countdown--boxes .${p}__countdown-unit{padding:.55em .5em;border-radius:8px;background:rgba(127,127,127,.18);border:1px solid rgba(127,127,127,.3)}` +
  `.${p}__countdown--inline .${p}__countdown-unit{flex-direction:row;align-items:baseline;gap:3px;min-width:0}` +
  `.${p}__countdown--inline .${p}__countdown-unit+.${p}__countdown-unit::before{content:':';margin-inline-end:5px;opacity:.6}` +
  `.${p}__countdown--inline .${p}__countdown-unit small{display:none}` +
  `.${p}__trust{display:flex;flex-wrap:wrap;gap:6px 18px;margin:0;padding:0;list-style:none;font-size:13px;font-weight:600}` +
  `.${p}__trust li::before{content:'\\2713';margin-inline-end:6px;font-weight:800}`;

/** Per-hero colours for the promo pieces (`color` is the words' heading colour). `within` narrows to one panel. */
export const promoColorCss = (scope: string, p: string, promo: HeroPromoParts, color: string, within = ""): string =>
  `.${scope}${within} .${p}__badge{background:${promo.badge.style === "solid" ? promo.badge.background : "transparent"};color:${promo.badge.style === "solid" ? promo.badge.color : promo.badge.background};border-color:${promo.badge.background}}` +
  `.${scope}${within} .${p}__countdown,.${scope}${within} .${p}__trust{color:${color}}`;
