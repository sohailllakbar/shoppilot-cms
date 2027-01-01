import { t } from "@shoppilot/shared";
import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { LineIcon } from "./LineIcon";

type TextFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: "text" | "email" | "tel" | "password";
  required?: boolean;
  autoComplete?: string;
  /** Small text under the field, until there is something wrong to say. */
  hint?: string;
  /** What to say when it is empty. The standard is "Please enter your ...". */
  missing?: string;
  /** Lines of a larger field. */
  rows?: number;
  minLength?: number;
  maxLength?: number;
  /** Offered while typing. Anything else may be typed too. */
  suggestions?: string[];
  inputMode?: "decimal" | "numeric";
  /** Something wrong that only the store knows. */
  problem?: string;
  onEnter?: () => void;
};

type Box = HTMLInputElement | HTMLTextAreaElement;

/** "ZIP code" stays as it is. */
const lower = (label: string) => (/^[A-Z]{2}/.test(label) ? label : label.charAt(0).toLowerCase() + label.slice(1));
const phoneProblem = (value: string) => (value.trim() && value.replace(/\D/g, "").length < 7 ? t("This phone number looks too short.") : "");

const whatIsWrong = (box: Box, label: string, missing?: string) => {
  const { validity } = box;
  if (validity.valueMissing) return missing ?? t("Please enter your {field}.", { field: lower(label) });
  if (validity.typeMismatch) return t("Please enter the whole email, such as name@example.com.");
  if (validity.tooShort) return t("Please use at least {count} characters.", { count: box.minLength });
  return box.validationMessage;
};

/** A field with its name inside. The name moves up when there is text, and mistakes are explained right under it. */
export function TextField({ label, value, onChange, type = "text", required = false, autoComplete, hint = "", missing, rows, minLength, maxLength, suggestions = [], inputMode, problem = "", onEnter }: TextFieldProps) {
  const id = useId();
  const box = useRef<Box>(null);
  const [wrong, setWrong] = useState("");
  const [isShown, setIsShown] = useState(false);
  const isPassword = type === "password";
  const message = wrong || problem;
  const about = message || hint;

  useEffect(() => {
    if (type === "tel") box.current?.setCustomValidity(phoneProblem(value));
  }, [type, value]);

  const shared = {
    id,
    value,
    required,
    autoComplete,
    minLength: minLength ?? (isPassword && autoComplete === "new-password" ? 8 : undefined),
    maxLength,
    inputMode,
    placeholder: " ",
    "aria-invalid": message ? true : undefined,
    "aria-describedby": about ? `${id}-about` : undefined,
    onChange: (event: FormEvent<Box>) => {
      setWrong("");
      onChange(event.currentTarget.value);
    },
    // An empty field is only a mistake once the form is sent.
    onBlur: () => {
      if (box.current?.value && !box.current.validity.valid) setWrong(whatIsWrong(box.current, label, missing));
    },
    onInvalid: (event: FormEvent<Box>) => {
      event.preventDefault();
      const field = event.currentTarget;
      setWrong(whatIsWrong(field, label, missing));
      if (field.form?.querySelector("select:invalid, input:invalid, textarea:invalid") === field) field.focus();
    },
    onKeyDown: (event: KeyboardEvent<Box>) => {
      if (!onEnter || event.key !== "Enter") return;
      event.preventDefault();
      onEnter();
    },
    className: `peer block w-full rounded-control border bg-white px-4 pb-2 pt-[1.625rem] text-base text-slate-950 outline-none transition-colors focus:ring-1 ${isPassword ? "pe-20" : ""} ${message ? "border-red-600 focus:border-red-600 focus:ring-red-600" : "border-slate-300 hover:border-slate-500 focus:border-slate-950 focus:ring-slate-950"}`
  };

  return (
    <div>
      <div className="relative">
        {rows ? (
          <textarea ref={(node) => { box.current = node; }} rows={rows} {...shared} />
        ) : (
          <input ref={(node) => { box.current = node; }} type={isPassword && isShown ? "text" : type} list={suggestions.length ? `${id}-list` : undefined} {...shared} />
        )}
        <label htmlFor={id} className="pointer-events-none absolute start-4 end-4 top-2 truncate text-xs text-slate-600 transition-all duration-150 peer-placeholder-shown:top-[1.0625rem] peer-placeholder-shown:text-base peer-focus:top-2 peer-focus:text-xs peer-autofill:top-2 peer-autofill:text-xs">{label}</label>
        {isPassword ? (
          <button type="button" aria-pressed={isShown} aria-label={t("Show the password")} onClick={() => setIsShown((current) => !current)} className="absolute inset-y-0 end-0 min-w-16 px-4 text-sm text-slate-600 underline-offset-4 hover:text-slate-950 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">
            {isShown ? t("Hide") : t("Show")}
          </button>
        ) : null}
        {suggestions.length ? <datalist id={`${id}-list`}>{suggestions.map((name) => <option key={name} value={name} />)}</datalist> : null}
      </div>
      {about ? <p id={`${id}-about`} role={message ? "alert" : undefined} className={`mt-1.5 text-sm leading-5 ${message ? "text-red-700" : "text-slate-600"}`}>{about}</p> : null}
    </div>
  );
}

/** The same look for a short list to choose from. */
export function SelectField({ label, value, onChange, options, required = false, placeholder, autoComplete, problem = "" }: { label: string; value: string; onChange: (value: string) => void; options: ReadonlyArray<readonly [value: string, label: string, isOff?: boolean]>; required?: boolean; placeholder?: string; autoComplete?: string; problem?: string }) {
  const id = useId();
  const [isMissing, setIsMissing] = useState(false);
  const message = isMissing ? t("Please choose one.") : problem;
  return (
    <div>
      <div className="relative">
        <select
          id={id}
          required={required}
          value={value}
          autoComplete={autoComplete}
          aria-invalid={message ? true : undefined}
          aria-describedby={message ? `${id}-about` : undefined}
          onChange={(event) => {
            setIsMissing(false);
            onChange(event.target.value);
          }}
          onInvalid={(event) => {
            event.preventDefault();
            const list = event.currentTarget;
            setIsMissing(true);
            if (list.form?.querySelector("select:invalid, input:invalid, textarea:invalid") === list) list.focus();
          }}
          className={`block w-full appearance-none rounded-control border bg-white pb-2 ps-4 pe-11 pt-[1.625rem] text-base text-slate-950 outline-none transition-colors focus:ring-1 ${message ? "border-red-600 focus:border-red-600 focus:ring-red-600" : "border-slate-300 hover:border-slate-500 focus:border-slate-950 focus:ring-slate-950"}`}
        >
          {placeholder ? <option value="" disabled>{placeholder}</option> : null}
          {options.map(([key, name, isOff]) => <option key={key} value={key} disabled={isOff}>{name}</option>)}
        </select>
        <label htmlFor={id} className="pointer-events-none absolute start-4 end-11 top-2 truncate text-xs text-slate-600">{label}</label>
        <LineIcon name="down" className="pointer-events-none absolute end-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600" />
      </div>
      {message ? <p id={`${id}-about`} role="alert" className="mt-1.5 text-sm leading-5 text-red-700">{message}</p> : null}
    </div>
  );
}

/** One calm box for good news, and one for what went wrong. */
export function Notice({ tone, children }: { tone: "good" | "bad"; children: ReactNode }) {
  return (
    <div role={tone === "bad" ? "alert" : "status"} className={`flex gap-3 rounded-box px-4 py-3 text-sm leading-6 ${tone === "good" ? "bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-800"}`}>
      <LineIcon name={tone === "good" ? "check" : "alert"} className="mt-0.5 h-5 w-5 shrink-0" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
