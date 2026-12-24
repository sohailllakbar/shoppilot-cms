"use client";

import {
  cascadeSource,
  createDefaultWordsPanel,
  defaultPhotoValues,
  defaultRowValues,
  defaultWordsValues,
  isCascadeOverridden,
  isWordsCopyOverridden,
  resolveCascade,
  resolveWordsCopy,
  wordsBaseCopy,
  wordsCopySource,
  type Cascade,
  type HeroCopyKey,
  type HeroDevice,
  type SplitPhotoPanel,
  type SplitPhotoValues,
  type SplitRowValues,
  type SplitWordsPanel,
  type SplitWordsValues
} from "@shoppilot/shared";
import { createContext, useContext, useMemo } from "react";
import type { ReactNode } from "react";
import { Switch } from "../../../../../hero-kit/controls";
import { CopyFieldView, DeviceFieldView, PlainFieldView, type CopyBinding, type DeviceBinding } from "../../../../../hero-kit/fields";
import { getIn, stableStringify } from "../../../../../hero-kit/history";
import { defaultAt, type SplitEditor } from "./useSplitEditor";

/* -------------------------------------------------------------------------- */
/* Editor context                                                              */
/* -------------------------------------------------------------------------- */

const EditorContext = createContext<SplitEditor | null>(null);
export const SplitEditorProvider = EditorContext.Provider;

export const useSplit = (): SplitEditor => {
  const editor = useContext(EditorContext);
  if (!editor) throw new Error("useSplit must be used inside the Split builder");
  return editor;
};

/* -------------------------------------------------------------------------- */
/* Same-on-every-device settings                                               */
/* -------------------------------------------------------------------------- */

/** A setting that is the same on every device. `path` (such as `panels.1.radius`) enables the per-setting reset. */
export function Field({ label, path, help, htmlFor, children }: { label: string; path?: string; help?: string; htmlFor?: string; children: ReactNode }) {
  const editor = useSplit();
  const modified = useMemo(
    () => (path ? stableStringify(getIn(editor.config, path)) !== stableStringify(defaultAt(editor.config, path)) : false),
    [editor.config, path]
  );

  return (
    <PlainFieldView label={label} htmlFor={htmlFor} help={help} modified={modified} onReset={path ? () => editor.reset(path) : undefined}>
      {children}
    </PlainFieldView>
  );
}

/* -------------------------------------------------------------------------- */
/* Per-device settings                                                         */
/* -------------------------------------------------------------------------- */

type LooseCascade = Cascade<Record<string, unknown>>;

/** Reads one key of a cascade the way the field views want it: value, source, who has overrides, and the reset. */
const bindingFor = <V,>(
  device: HeroDevice,
  cascade: LooseCascade,
  key: string,
  builtIn: Record<string, unknown>,
  set: (next: V) => void,
  reset: () => void
): DeviceBinding<V> => ({
  device,
  value: resolveCascade(cascade, device)[key] as V,
  source: cascadeSource(cascade, device, key),
  own: isCascadeOverridden(cascade, device, key),
  customised: (["tablet", "mobile"] as const).filter((other) => isCascadeOverridden(cascade, other, key)),
  modifiedOnDesktop: device === "desktop" && stableStringify(cascade.base[key]) !== stableStringify(builtIn[key]),
  set,
  reset
});

type DeviceChildren<V> = (value: V, set: (next: V) => void) => ReactNode;
type FieldProps = { label: string; help?: string; htmlFor?: string };

/** A setting of the whole row (arrangement, ratio, height, stacking order) that can differ per device. */
export function RowField<K extends keyof SplitRowValues>({ label, valueKey, help, htmlFor, children }: FieldProps & { valueKey: K; children: DeviceChildren<SplitRowValues[K]> }) {
  const editor = useSplit();
  const binding = bindingFor<SplitRowValues[K]>(
    editor.device,
    editor.config.row.responsive as unknown as LooseCascade,
    valueKey,
    defaultRowValues() as unknown as Record<string, unknown>,
    (next) => editor.setRow(valueKey, next),
    () => editor.resetRow(valueKey)
  );

  return (
    <DeviceFieldView label={label} htmlFor={htmlFor} help={help} binding={binding}>
      {children}
    </DeviceFieldView>
  );
}

/** A setting of one photo panel (focus area, zoom) that can differ per device. */
export function PhotoField<K extends keyof SplitPhotoValues>({
  panel,
  label,
  valueKey,
  help,
  htmlFor,
  children
}: FieldProps & { panel: SplitPhotoPanel; valueKey: K; children: DeviceChildren<SplitPhotoValues[K]> }) {
  const editor = useSplit();
  const binding = bindingFor<SplitPhotoValues[K]>(
    editor.device,
    panel.responsive as unknown as LooseCascade,
    valueKey,
    defaultPhotoValues() as unknown as Record<string, unknown>,
    (next) => editor.setPanelValue(panel.id, valueKey, next),
    () => editor.resetPanelValue(panel.id, valueKey)
  );

  return (
    <DeviceFieldView label={label} htmlFor={htmlFor} help={help} binding={binding}>
      {children}
    </DeviceFieldView>
  );
}

/** A setting of one words panel (sizes, padding, alignment, what is shown) that can differ per device. */
export function WordsField<K extends keyof SplitWordsValues>({
  panel,
  label,
  valueKey,
  help,
  htmlFor,
  children
}: FieldProps & { panel: SplitWordsPanel; valueKey: K; children: DeviceChildren<SplitWordsValues[K]> }) {
  const editor = useSplit();
  const binding = bindingFor<SplitWordsValues[K]>(
    editor.device,
    panel.responsive as unknown as LooseCascade,
    valueKey,
    defaultWordsValues() as unknown as Record<string, unknown>,
    (next) => editor.setPanelValue(panel.id, valueKey, next),
    () => editor.resetPanelValue(panel.id, valueKey)
  );

  return (
    <DeviceFieldView label={label} htmlFor={htmlFor} help={help} binding={binding}>
      {children}
    </DeviceFieldView>
  );
}

/**
 * Words (heading, supporting text, button text) of one panel that can differ per
 * device. On tablet and mobile the box shows only the words written for that
 * device: empty means "use the words from the device above", and those inherited
 * words appear as the placeholder.
 */
export function WordsCopyField({
  panel,
  label,
  copyKey,
  help,
  htmlFor,
  children
}: FieldProps & { panel: SplitWordsPanel; copyKey: HeroCopyKey; children: (value: string, set: (next: string) => void, inherited: string) => ReactNode }) {
  const editor = useSplit();
  const { device } = editor;
  const words = resolveWordsCopy(panel, device);
  const builtIn = wordsBaseCopy(createDefaultWordsPanel(panel.id));

  const binding: CopyBinding = {
    device,
    value: device === "desktop" ? words[copyKey] : (panel.copy[device][copyKey] ?? ""),
    // What this device would show if its own box were left empty.
    inherited: device === "desktop" ? "" : words[copyKey],
    source: wordsCopySource(panel, device, copyKey),
    own: isWordsCopyOverridden(panel, device, copyKey),
    customised: (["tablet", "mobile"] as const).filter((other) => isWordsCopyOverridden(panel, other, copyKey)),
    modifiedOnDesktop: device === "desktop" && words[copyKey] !== builtIn[copyKey],
    set: (next) => editor.setPanelCopy(panel.id, copyKey, next),
    reset: () => editor.resetPanelCopy(panel.id, copyKey)
  };

  return (
    <CopyFieldView label={label} htmlFor={htmlFor} help={help} binding={binding}>
      {children}
    </CopyFieldView>
  );
}

/** A "Show on <device>" switch, for settings that decide whether a part appears on the device being edited. */
export function ShowOnDevice({ checked, onChange, label }: { checked: boolean; onChange: (value: boolean) => void; label: string }) {
  const { device } = useSplit();
  return (
    <div className="flex items-center justify-between rounded-md bg-zinc-900/60 px-2.5 py-1.5">
      <span className="text-[11px] text-zinc-400">Show on {device}</span>
      <Switch checked={checked} onChange={onChange} label={`${label} on ${device}`} />
    </div>
  );
}
