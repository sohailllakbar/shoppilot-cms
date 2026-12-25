"use client";

import { cloneBannerConfig, createDefaultBannerConfig, type BannerConfig, type HeroDevice } from "@shoppilot/shared";
import { createContext, useCallback, useContext, useState } from "react";
import { getIn, setIn, useEditHistory } from "../../../../../hero-kit/history";

/** Local editing state for the Full Banner builder: the working config, undo/redo and the previewed device. */
export function useBannerEditor(initial: BannerConfig) {
  const history = useEditHistory<BannerConfig>(initial, cloneBannerConfig);
  const [device, setDevice] = useState<HeroDevice>("desktop");
  const { config, update } = history;

  /** Sets a value at a path such as `sizing.mobile.shape`. */
  const set = useCallback((path: string, value: unknown) => update((draft) => setIn(draft as unknown as Record<string, unknown>, path, value), path), [update]);

  /** Puts a value back to its built-in default. */
  const reset = useCallback(
    (path: string) => update((draft) => setIn(draft as unknown as Record<string, unknown>, path, cloneBannerConfig(getIn(createDefaultBannerConfig(), path) as never))),
    [update]
  );

  return {
    config,
    device,
    setDevice,
    update,
    set,
    reset,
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

export type BannerEditor = ReturnType<typeof useBannerEditor>;

const EditorContext = createContext<BannerEditor | null>(null);
export const BannerEditorProvider = EditorContext.Provider;

export const useBanner = (): BannerEditor => {
  const editor = useContext(EditorContext);
  if (!editor) throw new Error("useBanner must be used inside the Full Banner builder");
  return editor;
};
