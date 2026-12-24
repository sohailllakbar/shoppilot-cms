import type { ValueSource } from "./cascade";
import type { HeroCopy, HeroCopyKey, HeroDevice } from "./types";

/**
 * Different words per device, for any style that has a heading, highlighted
 * words, supporting text and up to two buttons.
 *
 * It follows the same cascade as every other responsive setting: tablet starts
 * from the desktop words, mobile from tablet's, and a device only stores what
 * the merchant deliberately wrote for it. A blank value is never an override:
 * while someone is retyping a phone heading the box is momentarily empty, and
 * treating that as "use the words above" is what lets them clear it without the
 * field snapping back.
 */

export type HeroCopyOverrides = {
  tablet: Partial<HeroCopy>;
  mobile: Partial<HeroCopy>;
};

export const heroCopyKeys: readonly HeroCopyKey[] = ["heading", "highlight", "description", "primaryLabel", "secondaryLabel"];

export const isCopySet = (value: string | undefined): value is string => typeof value === "string" && value.trim() !== "";

/** The words a device shows: the desktop words, then tablet's own, then mobile's own. */
export const resolveCopy = (base: HeroCopy, overrides: HeroCopyOverrides, device: HeroDevice): HeroCopy => {
  const words = { ...base };
  if (device === "desktop") return words;

  const layers = device === "tablet" ? [overrides.tablet] : [overrides.tablet, overrides.mobile];
  for (const layer of layers) {
    for (const key of heroCopyKeys) {
      const own = layer[key];
      if (isCopySet(own)) words[key] = own;
    }
  }
  return words;
};

/** True when this device has words of its own for `key` (a blank box does not count). */
export const isCopyKeyOverridden = (overrides: HeroCopyOverrides, device: HeroDevice, key: HeroCopyKey): boolean =>
  device !== "desktop" && isCopySet(overrides[device][key]);

export const copyKeySource = (overrides: HeroCopyOverrides, device: HeroDevice, key: HeroCopyKey): ValueSource => {
  if (device === "desktop") return "own";
  if (isCopySet(overrides[device][key])) return "own";
  if (device === "mobile" && isCopySet(overrides.tablet[key])) return "tablet";
  return "desktop";
};

/** Keys a tablet or mobile device has written its own words for. */
export const overriddenCopyKeys = (overrides: HeroCopyOverrides, device: Exclude<HeroDevice, "desktop">): HeroCopyKey[] =>
  heroCopyKeys.filter((key) => isCopySet(overrides[device][key]));

export const setCopyOverride = (overrides: HeroCopyOverrides, device: Exclude<HeroDevice, "desktop">, key: HeroCopyKey, value: string): HeroCopyOverrides => ({
  ...overrides,
  [device]: { ...overrides[device], [key]: value }
});

/** Hands a tablet or mobile device back to the words it inherits. */
export const clearCopyOverride = (overrides: HeroCopyOverrides, device: Exclude<HeroDevice, "desktop">, key: HeroCopyKey): HeroCopyOverrides => {
  const next = { ...overrides[device] };
  delete next[key];
  return { ...overrides, [device]: next };
};
