import type { HeroDevice } from "./types";

/**
 * The inheritance cascade, for any set of per-device values.
 *
 *   desktop  = base
 *   tablet   = base, then tablet's own overrides
 *   mobile   = base, then tablet's, then mobile's own
 *
 * A device never needs to be configured "in full": it stores only what the
 * merchant deliberately changed for it, and clearing an override hands the value
 * back to the one it inherits. Every hero style keeps its per-device values in
 * this shape, so the editor's "Use default" behaves the same everywhere.
 */

export type Cascade<T> = {
  base: T;
  tablet: Partial<T>;
  mobile: Partial<T>;
};

export type ValueSource = "own" | "tablet" | "desktop";

export const resolveCascade = <T extends object>(cascade: Cascade<T>, device: HeroDevice): T => {
  if (device === "desktop") return cascade.base;
  if (device === "tablet") return { ...cascade.base, ...cascade.tablet };
  return { ...cascade.base, ...cascade.tablet, ...cascade.mobile };
};

/** Where a device's value for `key` comes from — used to label controls "Inherited from Desktop". */
export const cascadeSource = <T extends object>(cascade: Cascade<T>, device: HeroDevice, key: keyof T): ValueSource => {
  if (device === "desktop") return "own";
  if (device === "tablet") return key in cascade.tablet ? "own" : "desktop";
  if (key in cascade.mobile) return "own";
  if (key in cascade.tablet) return "tablet";
  return "desktop";
};

export const isCascadeOverridden = <T extends object>(cascade: Cascade<T>, device: HeroDevice, key: keyof T): boolean =>
  device !== "desktop" && key in cascade[device];

export const cascadeOverriddenKeys = <T extends object>(cascade: Cascade<T>, device: Exclude<HeroDevice, "desktop">): Array<keyof T> =>
  Object.keys(cascade[device]) as Array<keyof T>;

export const setCascadeValue = <T extends object, K extends keyof T>(cascade: Cascade<T>, device: HeroDevice, key: K, value: T[K]): Cascade<T> => {
  if (device === "desktop") return { ...cascade, base: { ...cascade.base, [key]: value } };
  return { ...cascade, [device]: { ...cascade[device], [key]: value } };
};

export const clearCascadeOverride = <T extends object>(cascade: Cascade<T>, device: Exclude<HeroDevice, "desktop">, key: keyof T): Cascade<T> => {
  const next = { ...cascade[device] };
  delete next[key];
  return { ...cascade, [device]: next };
};

export const clearAllCascadeOverrides = <T extends object>(cascade: Cascade<T>, device: Exclude<HeroDevice, "desktop">): Cascade<T> => ({
  ...cascade,
  [device]: {}
});
