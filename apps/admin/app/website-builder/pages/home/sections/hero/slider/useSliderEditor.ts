"use client";

import { cloneSliderConfig, createDefaultSliderConfig, type SliderConfig, type HeroDevice } from "@shoppilot/shared";
import { createContext, useCallback, useContext, useState } from "react";
import { getIn, setIn, useEditHistory } from "../../../../../hero-kit/history";

/** Local editing state for the Banner Slider builder: the working config, undo/redo and the previewed device. */
export function useSliderEditor(initial: SliderConfig) {
  const history = useEditHistory<SliderConfig>(initial, cloneSliderConfig);
  const [device, setDevice] = useState<HeroDevice>("desktop");
  const { config, update } = history;

  /** Sets a value at a path such as `sizing.mobile.shape`. */
  const set = useCallback((path: string, value: unknown) => update((draft) => setIn(draft as unknown as Record<string, unknown>, path, value), path), [update]);

  /** Puts a value back to its built-in default. */
  const reset = useCallback(
    (path: string) => update((draft) => setIn(draft as unknown as Record<string, unknown>, path, cloneSliderConfig(getIn(createDefaultSliderConfig(), path) as never))),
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

export type SliderEditor = ReturnType<typeof useSliderEditor>;

const EditorContext = createContext<SliderEditor | null>(null);
export const SliderEditorProvider = EditorContext.Provider;

export const useSlider = (): SliderEditor => {
  const editor = useContext(EditorContext);
  if (!editor) throw new Error("useSlider must be used inside the Banner Slider builder");
  return editor;
};
