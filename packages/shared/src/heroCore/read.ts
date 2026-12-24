import { readColor } from "./colors";
import { isAllowedImageUrl } from "./images";
import { hrefForLink } from "./links";
import {
  heroButtonHovers,
  heroButtonIcons,
  heroButtonSizes,
  heroButtonVariants,
  heroHeightPresets,
  heroLinkTypes,
  heroOverlayPresets,
  heroOverlayTypes,
  heroPositions
} from "./options";
import type { HeroButton, HeroCopy, HeroCopyKey, HeroHeightSetting, HeroImage, HeroLink, HeroOverlay, HeroOverlayStop } from "./types";
import { heroCopyKeys } from "./words";

/**
 * The readers every style's normalizer is built from.
 *
 * A normalizer is the single door raw data walks through — a JSON blob from the
 * API, an older saved shape, something half-typed in the editor. These never
 * throw and never return an invalid value: wrong types fall back to the default,
 * numbers are clamped, colours and URLs that fail their grammar are replaced.
 * Lenient on purpose (the storefront must always render *something*); the API
 * validates strictly on the way in.
 */

export type Raw = Record<string, unknown>;

export const isRecord = (value: unknown): value is Raw => typeof value === "object" && value !== null && !Array.isArray(value);
export const asRecord = (value: unknown): Raw => (isRecord(value) ? value : {});

export const readNumber = (value: unknown, min: number, max: number, fallback: number): number => {
  const parsed = typeof value === "number" ? value : typeof value === "string" && value.trim() !== "" ? Number(value) : NaN;
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
};

export const readInt = (value: unknown, min: number, max: number, fallback: number): number =>
  Math.round(readNumber(value, min, max, fallback));

export const readString = (value: unknown, maxLength: number, fallback: string): string => {
  if (typeof value !== "string") return fallback;
  // Plain text only: tags never reach the page, they would be escaped anyway,
  // but stripping them keeps stored data honest.
  return value.replace(/<\/?[a-z][^>]*>/gi, "").slice(0, maxLength);
};

/**
 * Plain text that may hold line breaks. Windows line endings become `\n`, and a
 * run of blank lines is capped at `maxBreaks` in a row so a stray Enter can't
 * push the rest of the hero down the page. The renderer keeps the breaks that
 * remain (`white-space: pre-line`).
 */
export const readMultiline = (value: unknown, maxLength: number, fallback: string, maxBreaks: number): string => {
  if (typeof value !== "string") return fallback;
  const text = readString(value, maxLength, fallback).replace(/\r\n?/g, "\n");
  return text.replace(new RegExp(`\\n{${maxBreaks + 1},}`, "g"), "\n".repeat(maxBreaks));
};

export const readLine = (value: unknown, maxLength: number): string =>
  typeof value === "string" ? readString(value, maxLength, "").replace(/\s+/g, " ").trim() : "";

export const readBoolean = (value: unknown, fallback: boolean): boolean => (typeof value === "boolean" ? value : fallback);

export const readEnum = <T extends string>(value: unknown, options: readonly T[], fallback: T): T =>
  typeof value === "string" && (options as readonly string[]).includes(value) ? (value as T) : fallback;

export const readDate = (value: unknown): string | null =>
  typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value.slice(0, 10)) ? value.slice(0, 10) : null;

export const readImage = (value: unknown): HeroImage | null => {
  const raw = asRecord(value);
  const url = typeof raw.url === "string" ? raw.url.trim() : "";
  if (!url || !isAllowedImageUrl(url)) return null;
  return {
    url,
    width: readInt(raw.width, 0, 20000, 0),
    height: readInt(raw.height, 0, 20000, 0)
  };
};

export const readLink = (value: unknown, fallback: HeroLink): HeroLink => {
  if (!isRecord(value)) return { ...fallback };
  const type = readEnum(value.type, heroLinkTypes, "none");
  const linkValue = readString(value.value, 2000, "").trim();
  const link: HeroLink = { type, value: type === "none" ? "" : linkValue, label: readString(value.label, 160, "") };
  // A destination that doesn't resolve to a safe href is cleared rather than
  // kept: the type survives so the editor can ask for a new value, and the
  // storefront renders no button for an empty destination.
  if (link.value && !hrefForLink(link)) link.value = "";
  return link;
};

// The object readers below tolerate an undefined fallback: that is how
// `readOverrides` asks "is this value valid on its own?" (an invalid part comes
// back undefined/NaN and the whole override is dropped).
export const readFocal = (value: unknown, fallback: { x: number; y: number } | undefined) => {
  const raw = asRecord(value);
  return { x: readInt(raw.x, 0, 100, fallback?.x as number), y: readInt(raw.y, 0, 100, fallback?.y as number) };
};

export const readHeight = (value: unknown, fallback: HeroHeightSetting | undefined): HeroHeightSetting => {
  const raw = asRecord(value);
  return {
    preset: readEnum(raw.preset, heroHeightPresets, fallback?.preset as HeroHeightSetting["preset"]),
    custom: readInt(raw.custom, 200, 1600, fallback?.custom as number)
  };
};

const isInvalidValue = (value: unknown): boolean => {
  if (value === undefined || value === null) return true;
  if (typeof value === "number") return Number.isNaN(value);
  if (typeof value === "object") return Object.values(value as Record<string, unknown>).some(isInvalidValue);
  return false;
};

/** One reader per key of a per-device value record. */
export type Readers<T> = { [K in keyof T]: (value: unknown, fallback: T[K]) => T[K] };

/** Every key, each read (and clamped) against `fallback`. */
export const readValues = <T extends object>(readers: Readers<T>, value: unknown, fallback: T): T => {
  const raw = asRecord(value);
  const result = { ...fallback } as Record<string, unknown>;
  for (const key of Object.keys(readers)) {
    const reader = (readers as Record<string, (v: unknown, f: unknown) => unknown>)[key]!;
    result[key] = reader(raw[key], (fallback as Record<string, unknown>)[key]);
  }
  return result as T;
};

/**
 * Only the keys that are present *and valid on their own* survive. An invalid
 * override is dropped (so the device inherits) instead of being quietly
 * replaced with the base value and kept as a phantom "override".
 */
export const readOverrides = <T extends object>(readers: Readers<T>, value: unknown): Partial<T> => {
  const raw = asRecord(value);
  const result: Record<string, unknown> = {};
  for (const key of Object.keys(readers)) {
    if (!(key in raw)) continue;
    const reader = (readers as Record<string, (v: unknown, f: unknown) => unknown>)[key]!;
    const parsed = reader(raw[key], undefined);
    if (!isInvalidValue(parsed)) result[key] = parsed;
  }
  return result as Partial<T>;
};

const copyReaders: Record<HeroCopyKey, (value: unknown) => string> = {
  heading: (value) => readMultiline(value, 140, "", 1).trim(),
  highlight: (value) => readLine(value, 60),
  description: (value) => readMultiline(value, 400, "", 2).trim(),
  primaryLabel: (value) => readLine(value, 40),
  secondaryLabel: (value) => readLine(value, 40)
};

/** The words written for one smaller device. Only words that are actually written survive; a blank value is "use the words above", so it is dropped. */
export const readCopyOverrides = (value: unknown): Partial<HeroCopy> => {
  const raw = asRecord(value);
  const result: Partial<HeroCopy> = {};
  for (const key of heroCopyKeys) {
    const text = copyReaders[key](raw[key]);
    if (text !== "") result[key] = text;
  }
  return result;
};

export const readButton = (value: unknown, fallback: HeroButton): HeroButton => {
  const raw = asRecord(value);
  return {
    label: readString(raw.label, 40, fallback.label),
    link: readLink(raw.link, fallback.link),
    variant: readEnum(raw.variant, heroButtonVariants, fallback.variant),
    size: readEnum(raw.size, heroButtonSizes, fallback.size),
    background: readColor(raw.background, fallback.background),
    color: readColor(raw.color, fallback.color),
    borderColor: readColor(raw.borderColor, fallback.borderColor),
    borderWidth: readInt(raw.borderWidth, 0, 8, fallback.borderWidth),
    radius: readInt(raw.radius, 0, 999, fallback.radius),
    icon: readEnum(raw.icon, heroButtonIcons, fallback.icon),
    iconPosition: readEnum(raw.iconPosition, ["left", "right"] as const, fallback.iconPosition),
    hover: readEnum(raw.hover, heroButtonHovers, fallback.hover),
    newTab: readBoolean(raw.newTab, fallback.newTab)
  };
};

const readStops = (value: unknown, fallback: HeroOverlayStop[]): HeroOverlayStop[] => {
  if (!Array.isArray(value)) return fallback.map((stop) => ({ ...stop }));
  const stops = value.slice(0, 4).map((entry, index) => {
    const raw = asRecord(entry);
    const base = fallback[Math.min(index, fallback.length - 1)] ?? { color: "#000000", opacity: 50, position: index === 0 ? 0 : 100 };
    return {
      color: readColor(raw.color, base.color),
      opacity: readInt(raw.opacity, 0, 100, base.opacity),
      position: readInt(raw.position, 0, 100, base.position)
    };
  });
  return stops.length >= 2 ? stops : fallback.map((stop) => ({ ...stop }));
};

export const readOverlay = (value: unknown, fallback: HeroOverlay): HeroOverlay => {
  const raw = asRecord(value);
  return {
    enabled: readBoolean(raw.enabled, fallback.enabled),
    preset: readEnum(raw.preset, heroOverlayPresets, fallback.preset),
    type: readEnum(raw.type, heroOverlayTypes, fallback.type),
    color: readColor(raw.color, fallback.color),
    opacity: readInt(raw.opacity, 0, 100, fallback.opacity),
    angle: readInt(raw.angle, 0, 360, fallback.angle),
    radialPosition: readEnum(raw.radialPosition, heroPositions, fallback.radialPosition),
    stops: readStops(raw.stops, fallback.stops)
  };
};

export const readAnchorId = (value: unknown): string => {
  const id = readString(value, 64, "").trim();
  return /^[A-Za-z][A-Za-z0-9_-]*$/.test(id) ? id : "";
};

export const readClassName = (value: unknown): string =>
  readString(value, 120, "")
    .split(/\s+/)
    .filter((token) => /^[A-Za-z_][A-Za-z0-9_-]{0,39}$/.test(token))
    .slice(0, 5)
    .join(" ");
