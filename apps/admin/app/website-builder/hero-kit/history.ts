"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

/** JSON with sorted keys: two configs with the same content compare equal whatever order edits created their keys in. */
export const stableStringify = (value: unknown): string => {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.entries(value as Record<string, unknown>)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, entry]) => `${JSON.stringify(key)}:${stableStringify(entry)}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
};

/** Reads `a.b.0.c` out of nested objects and arrays; undefined if any step is missing. */
export const getIn = (source: unknown, path: string): unknown =>
  path.split(".").reduce<unknown>((current, key) => (current && typeof current === "object" ? (current as Record<string, unknown>)[key] : undefined), source);

/** Writes `value` at `a.b.0.c`, creating missing objects on the way. Mutates `target`. */
export const setIn = (target: Record<string, unknown>, path: string, value: unknown) => {
  const keys = path.split(".");
  let cursor = target;
  for (const key of keys.slice(0, -1)) {
    const next = cursor[key];
    if (!next || typeof next !== "object") cursor[key] = {};
    cursor = cursor[key] as Record<string, unknown>;
  }
  const last = keys[keys.length - 1];
  if (last) cursor[last] = value;
};

type History<T> = { past: T[]; present: T; future: T[] };

const historyLimit = 100;
/** Edits to the same control within this window collapse into one undo step (a slider drag is one step, not fifty). */
const coalesceWindowMs = 800;

/**
 * Local editing state for a hero builder: the working config and its undo/redo.
 * Everything here is in memory — changes reach the server only through an
 * explicit Save draft or Publish, which is what keeps a slider drag from hitting
 * the network and the live site untouched.
 *
 * `clone` must deep-copy the config; `update` hands the mutator a copy so the
 * previous config object is never touched.
 */
export function useEditHistory<T>(initial: T, clone: (value: T) => T) {
  const [history, setHistory] = useState<History<T>>({ past: [], present: initial, future: [] });
  const [baseline, setBaseline] = useState(() => stableStringify(initial));
  const lastEdit = useRef<{ key: string; at: number } | null>(null);

  const config = history.present;

  const commit = useCallback((produce: (current: T) => T, coalesceKey?: string) => {
    // Decided outside the state updater: updaters must stay pure (React may
    // run them twice), and "was this the same control a moment ago" is a
    // question about time, not about state.
    const now = Date.now();
    const previous = lastEdit.current;
    const wantsCoalesce = Boolean(coalesceKey && previous && previous.key === coalesceKey && now - previous.at < coalesceWindowMs);
    lastEdit.current = { key: coalesceKey ?? "", at: now };

    setHistory((current) => {
      const next = produce(current.present);
      if (next === current.present || stableStringify(next) === stableStringify(current.present)) return current;

      const coalesce = wantsCoalesce && current.past.length > 0;
      return {
        past: coalesce ? current.past : [...current.past, current.present].slice(-historyLimit),
        present: next,
        future: []
      };
    });
  }, []);

  /** Mutate a deep copy; the previous config object is never touched. */
  const update = useCallback(
    (mutate: (draft: T) => void, coalesceKey?: string) =>
      commit((current) => {
        const draft = clone(current);
        mutate(draft);
        return draft;
      }, coalesceKey),
    [commit, clone]
  );

  const undo = useCallback(() => {
    lastEdit.current = null;
    setHistory((current) => {
      const previous = current.past[current.past.length - 1];
      if (!previous) return current;
      return { past: current.past.slice(0, -1), present: previous, future: [current.present, ...current.future].slice(0, historyLimit) };
    });
  }, []);

  const redo = useCallback(() => {
    lastEdit.current = null;
    setHistory((current) => {
      const next = current.future[0];
      if (!next) return current;
      return { past: [...current.past, current.present].slice(-historyLimit), present: next, future: current.future.slice(1) };
    });
  }, []);

  /** Loads a config as the new clean starting point (after a fetch, save, publish or discard). */
  const load = useCallback((next: T, options: { clean?: boolean } = {}) => {
    lastEdit.current = null;
    setHistory({ past: [], present: next, future: [] });
    if (options.clean !== false) setBaseline(stableStringify(next));
  }, []);

  /** Marks whatever is on screen as saved without disturbing undo history. */
  const markSaved = useCallback((saved: T) => setBaseline(stableStringify(saved)), []);

  const serialized = useMemo(() => stableStringify(config), [config]);
  const isDirty = serialized !== baseline;

  // Ctrl/Cmd+Z and Shift+Ctrl/Cmd+Z / Ctrl+Y — but never steal them from a
  // text field, where the browser's own undo is what people expect.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      const target = event.target as HTMLElement | null;
      const typing = target && (target.isContentEditable || target.tagName === "TEXTAREA" || (target.tagName === "INPUT" && !["range", "checkbox", "radio", "color"].includes((target as HTMLInputElement).type)));
      if (typing) return;
      const key = event.key.toLowerCase();
      if (key === "z" && !event.shiftKey) {
        event.preventDefault();
        undo();
      } else if ((key === "z" && event.shiftKey) || key === "y") {
        event.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [undo, redo]);

  return {
    config,
    commit,
    update,
    undo,
    redo,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    load,
    markSaved,
    isDirty,
    serialized
  };
}
