"use client";

import {
  baseCopy,
  copySource,
  createDefaultConfig,
  isCopyOverridden,
  isOverridden,
  resolveDeviceCopy,
  resolveDeviceValues,
  valueSource,
  type HeroCopyKey,
  type HeroDeviceValues
} from "@shoppilot/shared";
import { createContext, useContext, useMemo } from "react";
import type { ReactNode } from "react";
import { CopyFieldView, DeviceFieldView, PlainFieldView, type CopyBinding, type DeviceBinding } from "../../../../../hero-kit/fields";
import { getIn, stableStringify, type HeroEditor } from "./useHeroEditor";

// The controls themselves (inputs, sliders, groups, …) are shared with every
// other hero builder; this file adds the parts that need Text Over Image's editor.
export * from "../../../../../hero-kit/controls";

/* -------------------------------------------------------------------------- */
/* Editor context                                                              */
/* -------------------------------------------------------------------------- */

const EditorContext = createContext<HeroEditor | null>(null);
export const EditorProvider = EditorContext.Provider;

export const useEditor = (): HeroEditor => {
  const editor = useContext(EditorContext);
  if (!editor) throw new Error("useEditor must be used inside the hero builder");
  return editor;
};

const defaults = createDefaultConfig();

/* -------------------------------------------------------------------------- */
/* Field wrappers                                                              */
/* -------------------------------------------------------------------------- */

/** A setting that is the same on every device. `path` enables the per-setting reset. */
export function Field({ label, path, help, htmlFor, children }: { label: string; path?: string; help?: string; htmlFor?: string; children: ReactNode }) {
  const editor = useEditor();
  const modified = useMemo(
    () => (path ? stableStringify(getIn(editor.config, path)) !== stableStringify(getIn(defaults, path)) : false),
    [editor.config, path]
  );

  return (
    <PlainFieldView label={label} htmlFor={htmlFor} help={help} modified={modified} onReset={path ? () => editor.reset(path) : undefined}>
      {children}
    </PlainFieldView>
  );
}

/**
 * A setting that can differ per device. It always edits the device chosen in
 * the toolbar, says whether the value there is its own or inherited, and
 * offers "Use default" to hand an override back.
 */
export function DeviceField<K extends keyof HeroDeviceValues>({
  label,
  valueKey,
  help,
  htmlFor,
  children
}: {
  label: string;
  valueKey: K;
  help?: string;
  htmlFor?: string;
  children: (value: HeroDeviceValues[K], set: (next: HeroDeviceValues[K]) => void) => ReactNode;
}) {
  const editor = useEditor();
  const { config, device } = editor;

  const binding: DeviceBinding<HeroDeviceValues[K]> = {
    device,
    value: resolveDeviceValues(config, device)[valueKey],
    source: valueSource(config, device, valueKey),
    own: device !== "desktop" && isOverridden(config, device, valueKey),
    customised: (["tablet", "mobile"] as const).filter((other) => isOverridden(config, other, valueKey)),
    modifiedOnDesktop: device === "desktop" && stableStringify(config.responsive.base[valueKey]) !== stableStringify(defaults.responsive.base[valueKey]),
    set: (next) => editor.setForDevice(valueKey, next),
    reset: () => editor.resetForDevice(valueKey)
  };

  return (
    <DeviceFieldView label={label} htmlFor={htmlFor} help={help} binding={binding}>
      {children}
    </DeviceFieldView>
  );
}

/**
 * Words (heading, supporting text, button text) that can differ per device.
 *
 * It edits the device chosen in the toolbar, like `DeviceField`. On tablet and
 * mobile the box shows only the words written for that device: empty means
 * "use the words from the device above", and those inherited words appear as
 * the placeholder so the merchant can see what they would be replacing.
 */
export function CopyField({
  label,
  copyKey,
  help,
  htmlFor,
  children
}: {
  label: string;
  copyKey: HeroCopyKey;
  help?: string;
  htmlFor?: string;
  children: (value: string, set: (next: string) => void, inherited: string) => ReactNode;
}) {
  const editor = useEditor();
  const { config, device } = editor;
  const words = resolveDeviceCopy(config, device);

  const binding: CopyBinding = {
    device,
    value: device === "desktop" ? words[copyKey] : (config.copy[device][copyKey] ?? ""),
    // What this device would show if its own box were left empty.
    inherited: device === "desktop" ? "" : words[copyKey],
    source: copySource(config, device, copyKey),
    own: isCopyOverridden(config, device, copyKey),
    customised: (["tablet", "mobile"] as const).filter((other) => isCopyOverridden(config, other, copyKey)),
    modifiedOnDesktop: device === "desktop" && baseCopy(config)[copyKey] !== baseCopy(defaults)[copyKey],
    set: (next) => editor.setCopyForDevice(copyKey, next),
    reset: () => editor.resetCopyForDevice(copyKey)
  };

  return (
    <CopyFieldView label={label} htmlFor={htmlFor} help={help} binding={binding}>
      {children}
    </CopyFieldView>
  );
}
