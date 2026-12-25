import type { ValueSource } from "../heroCore/cascade";
import type { HeroCopy, HeroCopyKey, HeroDevice } from "../heroCore/types";
import { clearCopyOverride, copyKeySource, isCopyKeyOverridden, overriddenCopyKeys, resolveCopy, setCopyOverride } from "../heroCore/words";
import { createDefaultWordsPanel } from "./defaults";
import type { SplitWordsPanel } from "./types";

/**
 * Different words per device for one Words panel. The cascade (tablet starts from
 * desktop, mobile from tablet, a blank box means "use the words above") is the
 * one every style shares in heroCore/words. What is specific here is where a
 * panel keeps its desktop words: in `content` and on its two buttons. The
 * renderer and the editor both go through these helpers, so what the editor says
 * a device shows is what the device shows.
 */

/** The panel's desktop words — the starting point every device inherits from. */
export const wordsBaseCopy = (panel: SplitWordsPanel): HeroCopy => ({
  heading: panel.content.heading,
  highlight: panel.content.highlight,
  description: panel.content.description,
  primaryLabel: panel.buttons.primary.label,
  secondaryLabel: panel.buttons.secondary.label
});

/** The words a device shows: the desktop words, then tablet's own, then mobile's own. */
export const resolveWordsCopy = (panel: SplitWordsPanel, device: HeroDevice): HeroCopy => resolveCopy(wordsBaseCopy(panel), panel.copy, device);

/** True when this device has words of its own for `key` (a blank box does not count). */
export const isWordsCopyOverridden = (panel: SplitWordsPanel, device: HeroDevice, key: HeroCopyKey): boolean => isCopyKeyOverridden(panel.copy, device, key);

export const wordsCopySource = (panel: SplitWordsPanel, device: HeroDevice, key: HeroCopyKey): ValueSource => copyKeySource(panel.copy, device, key);

/** Keys a tablet or mobile device has written its own words for. */
export const wordsCopyOverrideKeys = (panel: SplitWordsPanel, device: Exclude<HeroDevice, "desktop">): HeroCopyKey[] => overriddenCopyKeys(panel.copy, device);

/** Desktop writes the panel's real fields; tablet and mobile write their own layer. */
export const setWordsCopy = (panel: SplitWordsPanel, device: HeroDevice, key: HeroCopyKey, value: string): SplitWordsPanel => {
  if (device !== "desktop") return { ...panel, copy: setCopyOverride(panel.copy, device, key, value) };

  switch (key) {
    case "heading":
      return { ...panel, content: { ...panel.content, heading: value } };
    case "highlight":
      return { ...panel, content: { ...panel.content, highlight: value } };
    case "description":
      return { ...panel, content: { ...panel.content, description: value } };
    case "primaryLabel":
      return { ...panel, buttons: { ...panel.buttons, primary: { ...panel.buttons.primary, label: value } } };
    case "secondaryLabel":
      return { ...panel, buttons: { ...panel.buttons, secondary: { ...panel.buttons.secondary, label: value } } };
  }
};

/** Tablet/mobile: hand the words back to the device above. Desktop: back to the built-in default words. */
export const resetWordsCopy = (panel: SplitWordsPanel, device: HeroDevice, key: HeroCopyKey): SplitWordsPanel => {
  if (device === "desktop") return setWordsCopy(panel, "desktop", key, wordsBaseCopy(createDefaultWordsPanel(panel.id))[key]);
  return { ...panel, copy: clearCopyOverride(panel.copy, device, key) };
};
