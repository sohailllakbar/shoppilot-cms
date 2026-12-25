import {
  cascadeOverriddenKeys,
  cascadeSource,
  clearAllCascadeOverrides,
  clearCascadeOverride,
  isCascadeOverridden,
  resolveCascade,
  setCascadeValue,
  type ValueSource
} from "../heroCore/cascade";
import type { HeroDevice, HeroDeviceValues, TextOverImageConfig } from "./types";

/**
 * The inheritance cascade for a Text Over Image hero (the rule itself, shared by
 * every style, lives in heroCore/cascade).
 *
 *   desktop  = base
 *   tablet   = base, then tablet's own overrides
 *   mobile   = base, then tablet's, then mobile's own
 *
 * A device never needs to be configured "in full": it stores only what the
 * merchant deliberately changed for it, and `clearDeviceOverride` is all it
 * takes to hand a value back to the inherited one.
 */

export type { ValueSource };

export const resolveDeviceValues = (config: TextOverImageConfig, device: HeroDevice): HeroDeviceValues => resolveCascade(config.responsive, device);

/** Where a device's value for `key` comes from — used to label controls "Inherited from Desktop". */
export const valueSource = (config: TextOverImageConfig, device: HeroDevice, key: keyof HeroDeviceValues): ValueSource =>
  cascadeSource(config.responsive, device, key);

export const isOverridden = (config: TextOverImageConfig, device: HeroDevice, key: keyof HeroDeviceValues): boolean =>
  isCascadeOverridden(config.responsive, device, key);

export const overriddenKeys = (config: TextOverImageConfig, device: Exclude<HeroDevice, "desktop">): Array<keyof HeroDeviceValues> =>
  cascadeOverriddenKeys(config.responsive, device);

export const setDeviceValue = <K extends keyof HeroDeviceValues>(
  config: TextOverImageConfig,
  device: HeroDevice,
  key: K,
  value: HeroDeviceValues[K]
): TextOverImageConfig => ({ ...config, responsive: setCascadeValue(config.responsive, device, key, value) });

export const clearDeviceOverride = (
  config: TextOverImageConfig,
  device: Exclude<HeroDevice, "desktop">,
  key: keyof HeroDeviceValues
): TextOverImageConfig => ({ ...config, responsive: clearCascadeOverride(config.responsive, device, key) });

/** Every setting *and* every word a tablet or mobile device has of its own, handed back to what it inherits. */
export const clearAllOverrides = (config: TextOverImageConfig, device: Exclude<HeroDevice, "desktop">): TextOverImageConfig => ({
  ...config,
  responsive: clearAllCascadeOverrides(config.responsive, device),
  copy: { ...config.copy, [device]: {} }
});
