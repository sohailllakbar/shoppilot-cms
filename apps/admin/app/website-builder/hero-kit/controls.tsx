"use client";

import { heroPositionLabels, heroPositions, type HeroPosition, say } from "@shoppilot/shared";
import { ChevronDown, RotateCcw } from "lucide-react";
import { useId, useState } from "react";
import type { ComponentType, ReactNode } from "react";

/**
 * The building blocks every hero builder (Text Over Image, Split, and the styles
 * after them) is made of. Nothing in here knows about a particular hero's
 * configuration — a control gets its value and a change handler, a group is just
 * a collapsible section — so a new hero style gets the same look, keyboard
 * behaviour and accessibility for free.
 */

/* -------------------------------------------------------------------------- */
/* Shared look                                                                 */
/* -------------------------------------------------------------------------- */

export const inputClass =
  "h-8 w-full rounded-md border border-zinc-700 bg-zinc-900 px-2.5 text-xs text-zinc-100 outline-none transition placeholder:text-zinc-500 hover:border-zinc-600 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/40 disabled:cursor-not-allowed disabled:opacity-50";

export const textareaClass =
  "w-full resize-y rounded-md border border-zinc-700 bg-zinc-900 px-2.5 py-2 text-xs leading-5 text-zinc-100 outline-none transition placeholder:text-zinc-500 hover:border-zinc-600 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/40";

export const buttonClass =
  "inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-zinc-700 bg-zinc-900 px-3 text-xs font-medium text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:cursor-not-allowed disabled:opacity-40";

/* -------------------------------------------------------------------------- */
/* Collapsible group                                                           */
/* -------------------------------------------------------------------------- */

export function Group({
  title,
  icon: Icon,
  summary,
  defaultOpen = false,
  children
}: {
  title: string;
  icon?: ComponentType<{ className?: string }>;
  summary?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  // On a phone everything starts folded: a short list of what can be changed, not one endless page.
  const [open, setOpen] = useState(() => defaultOpen && (typeof window === "undefined" || window.matchMedia("(min-width: 1024px)").matches));
  const id = useId();

  return (
    <section className="border-b border-zinc-800 last:border-b-0">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((value) => !value)}
          className="flex w-full items-center gap-2.5 px-4 py-3 text-left transition hover:bg-zinc-900/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-400"
        >
          {Icon ? <Icon className="h-4 w-4 shrink-0 text-zinc-500" /> : null}
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] font-semibold text-zinc-100">{title}</span>
            {summary ? <span className="block truncate text-[11px] text-zinc-500">{summary}</span> : null}
          </span>
          <ChevronDown className={`h-4 w-4 shrink-0 text-zinc-500 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      </h3>
      <div id={id} hidden={!open} className="space-y-4 px-4 pb-4 pt-1">
        {children}
      </div>
    </section>
  );
}

/** A smaller, nested expander for "Customize …" areas inside a group. */
export function Disclosure({ label, children, defaultOpen = false }: { label: string; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <div className="rounded-md border border-zinc-800 bg-zinc-950/40">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs font-medium text-zinc-300 transition hover:text-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-400"
      >
        {label}
        <ChevronDown className={`h-3.5 w-3.5 text-zinc-500 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <div id={id} hidden={!open} className="space-y-4 border-t border-zinc-800 px-3 py-3">
        {children}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Field shell                                                                 */
/* -------------------------------------------------------------------------- */

export function FieldShell({ label, htmlFor, help, action, children }: { label: string; htmlFor?: string; help?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <div className="flex min-h-5 items-center justify-between gap-2">
        <label htmlFor={htmlFor} className="text-xs font-medium text-zinc-300">
          {label}
        </label>
        {action}
      </div>
      {children}
      {help ? <p className="text-[11px] leading-4 text-zinc-500">{help}</p> : null}
    </div>
  );
}

export function ResetIcon({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className="inline-flex h-5 w-5 items-center justify-center rounded text-zinc-500 max-lg:-my-3 max-lg:-mr-3 transition hover:bg-zinc-800 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
    >
      <RotateCcw className="h-3 w-3" />
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/* Controls                                                                    */
/* -------------------------------------------------------------------------- */

export function TextInput({
  id,
  value,
  onChange,
  placeholder,
  maxLength,
  invalid,
  type = "text"
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  maxLength?: number;
  invalid?: boolean;
  type?: string;
}) {
  return (
    <input
      id={id}
      type={type}
      value={value}
      maxLength={maxLength}
      placeholder={placeholder}
      aria-invalid={invalid || undefined}
      onChange={(event) => onChange(event.target.value)}
      className={`${inputClass} ${invalid ? "border-red-500/70 focus:border-red-500 focus:ring-red-500/30" : ""}`}
    />
  );
}

export function TextArea({
  id,
  value,
  onChange,
  rows = 3,
  maxLength,
  placeholder
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  maxLength?: number;
  placeholder?: string;
}) {
  return (
    <div className="relative">
      <textarea id={id} value={value} rows={rows} maxLength={maxLength} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} className={textareaClass} />
      {maxLength ? (
        <span className={`pointer-events-none absolute bottom-1.5 right-2 text-[10px] ${value.length >= maxLength ? "text-amber-400" : "text-zinc-500"}`}>
          {value.length}/{maxLength}
        </span>
      ) : null}
    </div>
  );
}

export function Switch({ checked, onChange, label, id }: { checked: boolean; onChange: (checked: boolean) => void; label: string; id?: string }) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition before:absolute before:-inset-2 before:content-[''] max-lg:h-7 max-lg:w-12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 ${checked ? "bg-emerald-500" : "bg-zinc-700"}`}
    >
      <span className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform max-lg:h-6 max-lg:w-6 ${checked ? "translate-x-[18px] max-lg:translate-x-[22px]" : "translate-x-0.5"}`} />
    </button>
  );
}

/** A labelled on/off row — label on the left, switch on the right. */
export function SwitchRow({ label, help, checked, onChange, action }: { label: string; help?: string; checked: boolean; onChange: (checked: boolean) => void; action?: ReactNode }) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <label htmlFor={id} className="text-xs font-medium text-zinc-300">
          {label}
        </label>
        {help ? <p className="mt-0.5 text-[11px] leading-4 text-zinc-500">{help}</p> : null}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {action}
        <Switch id={id} checked={checked} onChange={onChange} label={label} />
      </div>
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
  columns
}: {
  value: T;
  options: Array<{ value: T; label: string; icon?: ComponentType<{ className?: string }>; title?: string }>;
  onChange: (value: T) => void;
  label: string;
  columns?: number;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="grid gap-0.5 rounded-md border border-zinc-700 bg-zinc-900 p-0.5"
      style={{ gridTemplateColumns: `repeat(${columns ?? options.length}, minmax(0, 1fr))` }}
    >
      {options.map((option) => {
        const active = option.value === value;
        const Icon = option.icon;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            title={option.title ?? option.label}
            onClick={() => onChange(option.value)}
            className={`flex h-7 items-center justify-center gap-1 rounded px-1.5 text-[11px] max-lg:px-0.5 font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${active ? "bg-zinc-700 text-strong shadow-sm" : "text-zinc-400 hover:text-zinc-100"}`}
          >
            {Icon ? <Icon className="h-3.5 w-3.5" /> : null}
            <span className="truncate max-lg:whitespace-normal max-lg:leading-tight">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function SelectInput<T extends string>({
  id,
  value,
  options,
  onChange
}: {
  id?: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (value: T) => void;
}) {
  return (
    <select id={id} value={value} onChange={(event) => onChange(event.target.value as T)} className={inputClass}>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

/** Range slider with an exact number box beside it. */
export function Slider({
  id,
  value,
  min,
  max,
  step = 1,
  unit = "",
  onChange,
  label
}: {
  id?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
  label: string;
}) {
  const clamp = (next: number) => Math.min(max, Math.max(min, Number.isFinite(next) ? next : min));
  return (
    <div className="flex items-center gap-2.5">
      <input
        id={id}
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-1.5 min-w-0 flex-1 cursor-pointer appearance-none rounded-full bg-zinc-700 accent-emerald-500 max-lg:h-11 max-lg:appearance-auto max-lg:bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
      />
      <span className="relative w-[4.5rem] shrink-0">
        <input
          type="number"
          aria-label={`${label} (exact value)`}
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(event) => {
            if (event.target.value === "") return;
            onChange(clamp(Number(event.target.value)));
          }}
          className={`${inputClass} pr-6 text-right tabular-nums`}
        />
        {unit ? <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-zinc-500">{unit}</span> : null}
      </span>
    </div>
  );
}

const quickColors = ["#ffffff", "#f5f1ea", "#e8c9a0", "#111827", "#000000"];

export function ColorInput({ id, value, onChange, label, allowTransparent }: { id?: string; value: string; onChange: (value: string) => void; label: string; allowTransparent?: boolean }) {
  const isTransparent = value === "transparent";
  const hex = /^#[0-9a-fA-F]{6}$/.test(value) ? value : /^#[0-9a-fA-F]{3}$/.test(value) ? `#${value.slice(1).split("").map((c) => c + c).join("")}` : "#000000";
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? value;
  const valid = shown === "transparent" ? Boolean(allowTransparent) : /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(shown);

  return (
    <div className="flex items-center gap-2 max-lg:flex-wrap">
      <input
        type="color"
        aria-label={say`${label} (colour picker)`}
        value={hex}
        onChange={(event) => {
          setDraft(null);
          onChange(event.target.value);
        }}
        className="h-8 w-9 shrink-0 cursor-pointer max-lg:h-11 max-lg:w-14 rounded-md border border-zinc-700 bg-zinc-900 p-0.5"
      />
      <input
        id={id}
        type="text"
        aria-label={`${label} (hex value)`}
        aria-invalid={!valid || undefined}
        value={isTransparent && draft === null ? "transparent" : shown}
        maxLength={11}
        onChange={(event) => {
          const next = event.target.value.trim();
          setDraft(next);
          if (/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(next) || (allowTransparent && next === "transparent")) {
            onChange(next.toLowerCase());
            setDraft(null);
          }
        }}
        onBlur={() => setDraft(null)}
        className={`${inputClass} w-24 font-mono uppercase ${valid ? "" : "border-red-500/70"}`}
      />
      <div className="flex gap-1 max-lg:gap-2">
        {quickColors.map((color) => (
          <button
            key={color}
            type="button"
            title={color}
            aria-label={`Use ${color}`}
            onClick={() => {
              setDraft(null);
              onChange(color);
            }}
            className={`hero-dot h-5 w-5 rounded-full border max-lg:h-9 max-lg:w-9 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${value === color ? "border-emerald-400 ring-1 ring-emerald-400" : "border-zinc-600 hover:border-zinc-300"}`}
            style={{ backgroundColor: color }}
          />
        ))}
        {allowTransparent ? (
          <button
            type="button"
            title="Transparent"
            aria-label="Use transparent"
            onClick={() => {
              setDraft(null);
              onChange("transparent");
            }}
            className={`hero-dot h-5 w-5 rounded-full border max-lg:h-9 max-lg:w-9 text-[9px] leading-none text-zinc-400 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${isTransparent ? "border-emerald-400 ring-1 ring-emerald-400" : "border-zinc-600 hover:border-zinc-300"}`}
            style={{ backgroundImage: "repeating-conic-gradient(rgb(var(--zinc-600)) 0% 25%, rgb(var(--zinc-800)) 0% 50%)", backgroundSize: "8px 8px" }}
          />
        ) : null}
      </div>
    </div>
  );
}

/** The 3×3 grid used for both "where does the text sit" and "which part of the photo". */
export function PositionGrid({
  value,
  onChange,
  label,
  highlight = "text"
}: {
  value: HeroPosition | null;
  onChange: (value: HeroPosition) => void;
  label: string;
  highlight?: "text" | "image";
}) {
  return (
    <div role="radiogroup" aria-label={label} className="grid aspect-[16/9] w-full max-w-[220px] grid-cols-3 max-lg:max-w-none gap-1 rounded-md border border-zinc-700 bg-zinc-900 p-1">
      {heroPositions.map((position) => {
        const active = position === value;
        return (
          <button
            key={position}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={say(heroPositionLabels[position])}
            title={say(heroPositionLabels[position])}
            onClick={() => onChange(position)}
            className={`group flex items-center justify-center rounded transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${active ? "bg-emerald-500/20" : "hover:bg-zinc-800"}`}
          >
            {highlight === "text" ? (
              <span className={`flex w-3/5 flex-col gap-0.5 ${position.includes("left") ? "items-start" : position.includes("right") ? "items-end" : "items-center"}`}>
                <span className={`h-1 w-full rounded-full ${active ? "bg-emerald-400" : "bg-zinc-600 group-hover:bg-zinc-400"}`} />
                <span className={`h-0.5 w-2/3 rounded-full ${active ? "bg-emerald-400/70" : "bg-zinc-700 group-hover:bg-zinc-500"}`} />
              </span>
            ) : (
              <span className={`h-2 w-2 rounded-full ${active ? "bg-emerald-400" : "bg-zinc-600 group-hover:bg-zinc-400"}`} />
            )}
          </button>
        );
      })}
    </div>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "warn" | "error" | "success"; children: ReactNode }) {
  const tones = {
    info: "border-sky-500/30 bg-sky-500/10 text-sky-200",
    warn: "border-amber-500/30 bg-amber-500/10 text-amber-200",
    error: "border-red-500/30 bg-red-500/10 text-red-200",
    success: "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
  };
  return (
    <p role={tone === "error" ? "alert" : undefined} className={`rounded-md border px-2.5 py-2 text-[11px] leading-4 ${tones[tone]}`}>
      {children}
    </p>
  );
}
