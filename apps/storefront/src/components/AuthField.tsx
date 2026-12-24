import { useState } from "react";

/** Labelled input for the sign-in and password forms. Passwords get a Show/Hide button. */
export function AuthField({ label, value, onChange, type = "text", required = false, autoComplete }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean; autoComplete?: string }) {
  const [revealed, setRevealed] = useState(false);
  const isPassword = type === "password";
  const inputId = `field-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

  return (
    <div>
      <label htmlFor={inputId} className="mb-2 block text-sm font-semibold text-slate-700">{label}</label>
      <div className="relative">
        <input id={inputId} required={required} minLength={isPassword ? 8 : undefined} autoComplete={autoComplete} type={isPassword && revealed ? "text" : type} value={value} onChange={(event) => onChange(event.target.value)} className={`min-h-12 w-full rounded-md border border-slate-300 bg-white px-4 py-3 text-base outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10 sm:text-sm ${isPassword ? "pr-20" : ""}`} />
        {isPassword ? (
          <button type="button" aria-pressed={revealed} onClick={() => setRevealed((current) => !current)} className="absolute inset-y-0 right-0 min-w-16 px-3 text-xs font-bold uppercase text-slate-500 hover:text-slate-950">
            {revealed ? "Hide" : "Show"}
          </button>
        ) : null}
      </div>
    </div>
  );
}
