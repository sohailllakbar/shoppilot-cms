import {
  clearCopyOverride,
  copyKeySource,
  heroCopyKeys,
  isCopyKeyOverridden,
  overriddenCopyKeys,
  resolveCopy,
  setCopyOverride
} from "../heroCore/words";
import type { ValueSource } from "./responsive";
import type { HeroCopy, HeroCopyKey, HeroDevice, TextOverImageConfig } from "./types";

/**
 * Different words per device for a Text Over Image hero. The cascade (tablet
 * starts from desktop, mobile from tablet, a blank box means "use the words
 * above") is shared with every style in heroCore/words. What is specific here is
 * where the desktop words live: in `content` and on the two buttons, exactly
 * where they always were, so nothing about a hero saved before this existed
 * changes.
 */

export { heroCopyKeys };

export const baseCopy = (config: TextOverImageConfig): HeroCopy => ({
  heading: config.content.heading,
  highlight: config.content.highlight,
  description: config.content.description,
  primaryLabel: config.buttons.primary.label,
  secondaryLabel: config.buttons.secondary.label
});

/** The words a device shows: the desktop words, then tablet's own, then mobile's own. */
export const resolveDeviceCopy = (config: TextOverImageConfig, device: HeroDevice): HeroCopy => resolveCopy(baseCopy(config), config.copy, device);

/** True when this device has words of its own for `key` (a blank box does not count). */
export const isCopyOverridden = (config: TextOverImageConfig, device: HeroDevice, key: HeroCopyKey): boolean =>
  isCopyKeyOverridden(config.copy, device, key);

export const copySource = (config: TextOverImageConfig, device: HeroDevice, key: HeroCopyKey): ValueSource => copyKeySource(config.copy, device, key);

/** Keys a tablet or mobile device has written its own words for. */
export const copyOverrideKeys = (config: TextOverImageConfig, device: Exclude<HeroDevice, "desktop">): HeroCopyKey[] =>
  overriddenCopyKeys(config.copy, device);

/** Desktop writes the real fields; tablet and mobile write their own layer. */
export const setDeviceCopy = (config: TextOverImageConfig, device: HeroDevice, key: HeroCopyKey, value: string): TextOverImageConfig => {
  if (device !== "desktop") return { ...config, copy: setCopyOverride(config.copy, device, key, value) };

  switch (key) {
    case "heading":
      return { ...config, content: { ...config.content, heading: value } };
    case "highlight":
      return { ...config, content: { ...config.content, highlight: value } };
    case "description":
      return { ...config, content: { ...config.content, description: value } };
    case "primaryLabel":
      return { ...config, buttons: { ...config.buttons, primary: { ...config.buttons.primary, label: value } } };
    case "secondaryLabel":
      return { ...config, buttons: { ...config.buttons, secondary: { ...config.buttons.secondary, label: value } } };
  }
};

/** Hands a tablet or mobile device back to the words it inherits. */
export const clearDeviceCopy = (config: TextOverImageConfig, device: Exclude<HeroDevice, "desktop">, key: HeroCopyKey): TextOverImageConfig => ({
  ...config,
  copy: clearCopyOverride(config.copy, device, key)
});
