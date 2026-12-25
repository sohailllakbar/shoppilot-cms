import type { HeroDevice } from "../heroCore/types";
import { resolveCascade } from "../heroCore/cascade";
import type {
  SplitConfig,
  SplitPanel,
  SplitPhotoPanel,
  SplitPhotoValues,
  SplitRowValues,
  SplitWordsPanel,
  SplitWordsValues
} from "./types";

/**
 * Small helpers for working with the panels of a split: finding one, which side
 * the photo is on, and the values a device actually uses. They are shared by the
 * renderer, the stylesheet and the editor so none of them re-derives the rules.
 */

export const isPhotoPanel = (panel: SplitPanel): panel is SplitPhotoPanel => panel.kind === "photo";
export const isWordsPanel = (panel: SplitPanel): panel is SplitWordsPanel => panel.kind === "words";

export const photoPanels = (config: SplitConfig): SplitPhotoPanel[] => config.panels.filter(isPhotoPanel);
export const wordsPanels = (config: SplitConfig): SplitWordsPanel[] => config.panels.filter(isWordsPanel);

export const findPanel = (config: SplitConfig, id: string): SplitPanel | undefined => config.panels.find((panel) => panel.id === id);

export const rowValues = (config: SplitConfig, device: HeroDevice): SplitRowValues => resolveCascade(config.row.responsive, device);
export const photoValues = (panel: SplitPhotoPanel, device: HeroDevice): SplitPhotoValues => resolveCascade(panel.responsive, device);
export const wordsValues = (panel: SplitWordsPanel, device: HeroDevice): SplitWordsValues => resolveCascade(panel.responsive, device);

/** Which side the first photo is on when the panels sit side by side. `null` when there is no photo panel. */
export const photoSide = (config: SplitConfig): "left" | "right" | null => {
  const photoIndex = config.panels.findIndex(isPhotoPanel);
  if (photoIndex < 0) return null;
  return photoIndex === 0 ? "left" : "right";
};

/** Reverses the order of the panels (the photo moves to the other side). */
export const swapPanelOrder = (config: SplitConfig): SplitConfig => ({ ...config, panels: [...config.panels].reverse() });

/** Replaces one panel with the result of `change`, leaving every other panel and setting alone. */
export const updatePanel = (config: SplitConfig, id: string, change: (panel: SplitPanel) => SplitPanel): SplitConfig => ({
  ...config,
  panels: config.panels.map((panel) => (panel.id === id ? change(panel) : panel))
});
