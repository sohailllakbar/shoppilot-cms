"use client";

import {
  baseCopy,
  clearDeviceCopy,
  clearDeviceOverride,
  cloneConfig,
  createDefaultConfig,
  setDeviceCopy,
  setDeviceValue,
  type HeroCopyKey,
  type HeroDevice,
  type HeroDeviceValues,
  type TextOverImageConfig
} from "@shoppilot/shared";
import { useCallback, useState } from "react";
import { getIn, setIn, stableStringify, useEditHistory } from "../../../../../hero-kit/history";

// Kept here so the panels' existing imports keep working.
export { getIn, stableStringify };

/**
 * Local editing state for the Text Over Image builder: the working config, its
 * undo/redo (shared with every hero builder, in hero-kit), and the active
 * device. Everything here is in memory — changes reach the server only through
 * an explicit Save draft or Publish.
 */
export function useHeroEditor(initial: TextOverImageConfig) {
  const history = useEditHistory<TextOverImageConfig>(initial, cloneConfig);
  const [device, setDevice] = useState<HeroDevice>("desktop");
  const { config, commit, update } = history;

  const set = useCallback(
    (path: string, value: unknown) => update((draft) => setIn(draft as unknown as Record<string, unknown>, path, value), path),
    [update]
  );

  const reset = useCallback(
    (path: string) => {
      const fallback = getIn(createDefaultConfig(), path);
      update((draft) => setIn(draft as unknown as Record<string, unknown>, path, cloneConfig(fallback)));
    },
    [update]
  );

  /** Sets a responsive value for the device being edited (desktop writes the base). */
  const setForDevice = useCallback(
    <K extends keyof HeroDeviceValues>(key: K, value: HeroDeviceValues[K]) =>
      commit((current) => setDeviceValue(current, device, key, value), `device.${device}.${key}`),
    [commit, device]
  );

  /** Mobile/tablet: drop the override so the value is inherited again. Desktop: back to the built-in default. */
  const resetForDevice = useCallback(
    (key: keyof HeroDeviceValues) =>
      commit((current) => {
        if (device === "desktop") {
          return setDeviceValue(current, "desktop", key, cloneConfig(createDefaultConfig().responsive.base[key]) as never);
        }
        return clearDeviceOverride(current, device, key);
      }),
    [commit, device]
  );

  /** Sets the words for the device being edited (desktop writes the real heading, text and button labels). */
  const setCopyForDevice = useCallback(
    (key: HeroCopyKey, value: string) => commit((current) => setDeviceCopy(current, device, key, value), `copy.${device}.${key}`),
    [commit, device]
  );

  /** Tablet/mobile: hand the words back to the device above. Desktop: back to the built-in default words. */
  const resetCopyForDevice = useCallback(
    (key: HeroCopyKey) =>
      commit((current) =>
        device === "desktop" ? setDeviceCopy(current, "desktop", key, baseCopy(createDefaultConfig())[key]) : clearDeviceCopy(current, device, key)
      ),
    [commit, device]
  );

  return {
    config,
    device,
    setDevice,
    update,
    set,
    reset,
    setForDevice,
    resetForDevice,
    setCopyForDevice,
    resetCopyForDevice,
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

export type HeroEditor = ReturnType<typeof useHeroEditor>;
