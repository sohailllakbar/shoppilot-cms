"use client";

import type { HeroDevice } from "@shoppilot/shared";
import type { ReactNode } from "react";
import { FieldShell, ResetIcon } from "./controls";

/**
 * How a setting is presented, separated from where its value lives.
 *
 * A hero style gives each field a *binding* — the current value, where it comes
 * from, and how to change or reset it — and these views draw the label, the
 * "Custom for Tablet" / "Inherited from Desktop" chips and the reset controls.
 * Text Over Image and Split keep their per-device values in different places
 * (one cascade versus one per panel), yet merchants get the same behaviour
 * everywhere because the behaviour lives here, once.
 */

export const deviceNames: Record<HeroDevice, string> = { desktop: "Desktop", tablet: "Tablet", mobile: "Mobile" };

const deviceChip: Record<Exclude<HeroDevice, "desktop">, string> = { tablet: "T", mobile: "M" };

/** Where a device's value comes from: its own, or inherited from tablet or desktop. */
export type BindingSource = "own" | "tablet" | "desktop";

type BaseBinding = {
  device: HeroDevice;
  source: BindingSource;
  /** Tablet or mobile has deliberately set its own value. */
  own: boolean;
  /** The other devices that have their own value (shown as small chips on desktop). */
  customised: Array<Exclude<HeroDevice, "desktop">>;
  /** On desktop: the value differs from the built-in default, so a reset is worth offering. */
  modifiedOnDesktop: boolean;
  reset: () => void;
};

export type DeviceBinding<V> = BaseBinding & {
  value: V;
  set: (next: V) => void;
};

export type CopyBinding = BaseBinding & {
  /** What the box shows: on tablet/mobile only the words written for that device. */
  value: string;
  /** What this device would show if its own box were left empty. */
  inherited: string;
  set: (next: string) => void;
};

/** A setting that is the same on every device. A reset shows once it differs from its default. */
export function PlainFieldView({
  label,
  help,
  htmlFor,
  modified,
  onReset,
  children
}: {
  label: string;
  help?: string;
  htmlFor?: string;
  modified?: boolean;
  onReset?: () => void;
  children: ReactNode;
}) {
  return (
    <FieldShell
      label={label}
      htmlFor={htmlFor}
      help={help}
      action={modified && onReset ? <ResetIcon label={`Reset ${label.toLowerCase()} to default`} onClick={onReset} /> : null}
    >
      {children}
    </FieldShell>
  );
}

function CustomisedChips({ binding, what }: { binding: BaseBinding; what: string }) {
  if (binding.device !== "desktop") return null;
  return (
    <>
      {binding.customised.map((other) => (
        <span key={other} title={`${deviceNames[other]} has its own ${what}`} className="rounded bg-amber-500/15 px-1 text-[10px] font-semibold leading-4 text-amber-300">
          {deviceChip[other]}
        </span>
      ))}
    </>
  );
}

function UseDefaultButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded px-1 text-[10px] font-medium leading-4 text-emerald-300 underline-offset-2 transition hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
    >
      Use default
    </button>
  );
}

/**
 * A setting that can differ per device. It always edits the device chosen in
 * the toolbar, says whether the value there is its own or inherited, and
 * offers "Use default" to hand an override back.
 */
export function DeviceFieldView<V>({
  label,
  binding,
  help,
  htmlFor,
  children
}: {
  label: string;
  binding: DeviceBinding<V>;
  help?: string;
  htmlFor?: string;
  children: (value: V, set: (next: V) => void) => ReactNode;
}) {
  const { device, own, source } = binding;

  const action = (
    <span className="flex items-center gap-1.5">
      <CustomisedChips binding={binding} what="value" />
      {device !== "desktop" ? (
        own ? (
          <>
            <span className="rounded bg-amber-500/15 px-1.5 text-[10px] font-semibold leading-4 text-amber-300">Custom for {deviceNames[device]}</span>
            <UseDefaultButton onClick={binding.reset} />
          </>
        ) : (
          <span className="text-[10px] leading-4 text-zinc-500">Inherited from {source === "tablet" ? "Tablet" : "Desktop"}</span>
        )
      ) : binding.modifiedOnDesktop ? (
        <ResetIcon label={`Reset ${label.toLowerCase()} to default`} onClick={binding.reset} />
      ) : null}
    </span>
  );

  return (
    <FieldShell label={label} htmlFor={htmlFor} help={help} action={action}>
      {children(binding.value, binding.set)}
    </FieldShell>
  );
}

/**
 * Words (heading, supporting text, button text) that can differ per device.
 *
 * It edits the device chosen in the toolbar, like `DeviceFieldView`. On tablet
 * and mobile the box shows only the words written for that device: empty means
 * "use the words from the device above", and those inherited words appear as the
 * placeholder so the merchant can see what they would be replacing.
 */
export function CopyFieldView({
  label,
  binding,
  help,
  htmlFor,
  children
}: {
  label: string;
  binding: CopyBinding;
  help?: string;
  htmlFor?: string;
  children: (value: string, set: (next: string) => void, inherited: string) => ReactNode;
}) {
  const { device, own, source } = binding;

  const action = (
    <span className="flex items-center gap-1.5">
      <CustomisedChips binding={binding} what="words" />
      {device !== "desktop" ? (
        own ? (
          <>
            <span className="rounded bg-amber-500/15 px-1.5 text-[10px] font-semibold leading-4 text-amber-300">Own words for {deviceNames[device]}</span>
            <UseDefaultButton onClick={binding.reset} />
          </>
        ) : (
          <span className="text-[10px] leading-4 text-zinc-500">Same as {source === "tablet" ? "Tablet" : "Desktop"}</span>
        )
      ) : binding.modifiedOnDesktop ? (
        <ResetIcon label={`Reset ${label.toLowerCase()} to default`} onClick={binding.reset} />
      ) : null}
    </span>
  );

  return (
    <FieldShell label={label} htmlFor={htmlFor} help={help} action={action}>
      {children(binding.value, binding.set, binding.inherited)}
    </FieldShell>
  );
}
