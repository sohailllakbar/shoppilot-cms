"use client";

import {
  clearCascadeOverride,
  cloneSplitConfig,
  createDefaultPhotoPanel,
  createDefaultSplitConfig,
  createDefaultWordsPanel,
  defaultPhotoValues,
  defaultRowValues,
  defaultWordsValues,
  isWordsPanel,
  resetWordsCopy,
  setCascadeValue,
  setWordsCopy,
  swapPanelOrder,
  updatePanel,
  type Cascade,
  type HeroCopyKey,
  type HeroDevice,
  type SplitConfig,
  type SplitPanel,
  type SplitRowValues
} from "@shoppilot/shared";
import { useCallback, useState } from "react";
import { getIn, setIn, useEditHistory } from "../../../../../hero-kit/history";

/**
 * The built-in value for a path in the config. A path inside `panels.N` is
 * answered from a fresh panel of the *same kind* as the one at index N — after
 * the photo and the words swap sides, index 0 is a words panel, and asking the
 * default config for its panel 0 would hand back a photo panel's defaults.
 */
export const defaultAt = (config: SplitConfig, path: string): unknown => {
  const match = /^panels\.(\d+)\.(.+)$/.exec(path);
  if (match) {
    const panel = config.panels[Number(match[1])];
    if (!panel) return undefined;
    const fresh = panel.kind === "photo" ? createDefaultPhotoPanel(panel.id) : createDefaultWordsPanel(panel.id);
    return getIn(fresh, match[2]!);
  }
  return getIn(createDefaultSplitConfig(), path);
};

type LooseCascade = Cascade<Record<string, unknown>>;

/**
 * Local editing state for the Split builder: the working config, its undo/redo
 * (shared with every hero builder, in hero-kit), and the active device.
 * Everything here is in memory — changes reach the server only through an
 * explicit Save draft or Publish.
 *
 * Split keeps per-device values in several places (the row, and each panel), so
 * the device-aware setters take the panel's id; the panel itself is found by id
 * because panels can change places.
 */
export function useSplitEditor(initial: SplitConfig) {
  const history = useEditHistory<SplitConfig>(initial, cloneSplitConfig);
  const [device, setDevice] = useState<HeroDevice>("desktop");
  const { config, commit, update } = history;

  /** Sets a plain (same-on-every-device) value at a path such as `panels.1.radius`. */
  const set = useCallback((path: string, value: unknown) => update((draft) => setIn(draft as unknown as Record<string, unknown>, path, value), path), [update]);

  /** Puts the value at a path back to its built-in default. */
  const reset = useCallback(
    (path: string) => update((draft) => setIn(draft as unknown as Record<string, unknown>, path, cloneSplitConfig(defaultAt(draft, path)))),
    [update]
  );

  /** Edits one panel in place (found by id), grouped with other edits to the same control. */
  const updatePanelById = useCallback(
    (id: string, mutate: (panel: SplitPanel) => void, coalesceKey?: string) =>
      update((draft) => {
        const panel = draft.panels.find((candidate) => candidate.id === id);
        if (panel) mutate(panel);
      }, coalesceKey),
    [update]
  );

  /* -------------------------------------------------------------- row values */

  const setRow = useCallback(
    <K extends keyof SplitRowValues>(key: K, value: SplitRowValues[K]) =>
      commit((current) => ({ ...current, row: { ...current.row, responsive: setCascadeValue(current.row.responsive, device, key, value) } }), `row.${device}.${key}`),
    [commit, device]
  );

  /** Tablet/mobile: drop the override so the value is inherited again. Desktop: back to the built-in default. */
  const resetRow = useCallback(
    (key: keyof SplitRowValues) =>
      commit((current) => ({
        ...current,
        row: {
          ...current.row,
          responsive:
            device === "desktop"
              ? setCascadeValue(current.row.responsive, "desktop", key, defaultRowValues()[key])
              : clearCascadeOverride(current.row.responsive, device, key)
        }
      })),
    [commit, device]
  );

  /* ------------------------------------------------------------ panel values */

  const setPanelValue = useCallback(
    (id: string, key: string, value: unknown) =>
      commit(
        (current) =>
          updatePanel(
            current,
            id,
            (panel) => ({ ...panel, responsive: setCascadeValue(panel.responsive as unknown as LooseCascade, device, key, value) }) as unknown as SplitPanel
          ),
        `panel.${id}.${device}.${key}`
      ),
    [commit, device]
  );

  const resetPanelValue = useCallback(
    (id: string, key: string) =>
      commit((current) =>
        updatePanel(current, id, (panel) => {
          const cascade = panel.responsive as unknown as LooseCascade;
          const builtIn = (panel.kind === "photo" ? defaultPhotoValues() : defaultWordsValues()) as unknown as Record<string, unknown>;
          const next = device === "desktop" ? setCascadeValue(cascade, "desktop", key, builtIn[key]) : clearCascadeOverride(cascade, device, key);
          return { ...panel, responsive: next } as unknown as SplitPanel;
        })
      ),
    [commit, device]
  );

  /* ------------------------------------------------------------- panel words */

  /** Sets the words for the device being edited (desktop writes the panel's real heading, text and button labels). */
  const setPanelCopy = useCallback(
    (id: string, key: HeroCopyKey, value: string) =>
      commit((current) => updatePanel(current, id, (panel) => (isWordsPanel(panel) ? setWordsCopy(panel, device, key, value) : panel)), `copy.${id}.${device}.${key}`),
    [commit, device]
  );

  /** Tablet/mobile: hand the words back to the device above. Desktop: back to the built-in default words. */
  const resetPanelCopy = useCallback(
    (id: string, key: HeroCopyKey) => commit((current) => updatePanel(current, id, (panel) => (isWordsPanel(panel) ? resetWordsCopy(panel, device, key) : panel))),
    [commit, device]
  );

  /** Moves the photo to the other side of the words. */
  const swapSides = useCallback(() => commit((current) => swapPanelOrder(current)), [commit]);

  return {
    config,
    device,
    setDevice,
    update,
    set,
    reset,
    updatePanelById,
    setRow,
    resetRow,
    setPanelValue,
    resetPanelValue,
    setPanelCopy,
    resetPanelCopy,
    swapSides,
    undo: history.undo,
    redo: history.redo,
    canUndo: history.canUndo,
    canRedo: history.canRedo,
    load: history.load,
    markSaved: history.markSaved,
    isDirty: history.isDirty,
    serialized: history.serialized
  };
}

export type SplitEditor = ReturnType<typeof useSplitEditor>;
