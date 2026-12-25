import type { ReactNode } from "react";
import { optionLabel, type NormalizedProductOption } from "../lib/productOptions";

export function ProductOptionSelector({
  option,
  selectedValue,
  onSelect,
  isChoiceDisabled,
  helper = null,
  error = "",
  id
}: {
  option: NormalizedProductOption;
  selectedValue: string;
  onSelect: (value: string) => void;
  isChoiceDisabled: (value: string) => boolean;
  helper?: ReactNode;
  error?: string;
  id?: string;
}) {
  return (
    <div id={id} role="group" aria-label={optionLabel(option.name)} className="mt-4 scroll-mt-28 first:mt-0">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-black uppercase tracking-[0.12em] text-slate-950">{optionLabel(option.name)}: <span className="font-semibold normal-case tracking-normal text-slate-600">{option.choices.find((choice) => choice.id === selectedValue)?.label || "Choose one"}</span></p>
        {helper ? <div className="text-xs font-semibold text-slate-500">{helper}</div> : null}
      </div>
      {error ? <p role="alert" className="mt-1.5 text-sm font-semibold text-red-700">{error}</p> : null}
      {option.type === "select" ? (
        <select
          value={selectedValue}
          onChange={(event) => onSelect(event.target.value)}
          className="mt-2 min-h-12 w-full rounded-2xl border border-slate-300 bg-white px-4 text-sm font-semibold outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
        >
          <option value="">Choose {optionLabel(option.name).toLowerCase()}</option>
          {option.choices.filter((choice) => choice.enabled !== false).map((choice) => (
            <option key={choice.id} value={choice.id} disabled={isChoiceDisabled(choice.id)}>
              {choice.label}{isChoiceDisabled(choice.id) ? " (unavailable)" : ""}
            </option>
          ))}
        </select>
      ) : (
        <div className="mt-2 flex flex-wrap gap-2">
          {option.choices.filter((choice) => choice.enabled !== false).map((choice) => {
            const isSelected = selectedValue === choice.id;
            const disabled = isChoiceDisabled(choice.id);
            const swatch = option.type === "color" ? choice.colorHex : "";
            return (
              <button
                key={choice.id}
                type="button"
                aria-pressed={isSelected}
                aria-label={`${disabled ? "Unavailable" : "Select"} ${choice.label} for ${optionLabel(option.name)}`}
                disabled={disabled}
                onClick={() => onSelect(choice.id)}
                className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full border px-4 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 ${
                  isSelected ? "border-brand bg-brand text-on-brand" : disabled ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 line-through" : "border-slate-300 bg-white text-slate-700 hover:border-slate-950"
                }`}
              >
                {swatch ? <span aria-hidden="true" className="h-4 w-4 rounded-full border border-black/10" style={{ backgroundColor: swatch }} /> : null}
                {choice.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
