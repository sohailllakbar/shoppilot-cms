import { t } from "@shoppilot/shared";
import type { ReactNode } from "react";
import { optionLabel, type NormalizedProductOption } from "../lib/productOptions";
import { StorePhoto } from "./StorePhoto";

export function ProductOptionSelector({
  option,
  selectedValue,
  onSelect,
  isChoiceDisabled,
  helper = null,
  note = "",
  error = "",
  photoOf,
  id
}: {
  option: NormalizedProductOption;
  selectedValue: string;
  onSelect: (value: string) => void;
  isChoiceDisabled: (value: string) => boolean;
  helper?: ReactNode;
  /** One sentence below the choices, such as "Runs small, take one size up". */
  note?: string;
  error?: string;
  /** A photo for each choice, when there is one. */
  photoOf?: Map<string, string>;
  id?: string;
}) {
  const name = t(optionLabel(option.name));
  const choices = option.choices.filter((choice) => choice.enabled !== false);
  const chosen = choices.find((choice) => choice.id === selectedValue)?.label ?? "";

  return (
    <div id={id} role="group" aria-label={name}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          <span className="font-medium text-slate-950">{name}{chosen ? ":" : ""}</span> {t(chosen)}
        </p>
        {helper}
      </div>
      {error ? <p role="alert" className="mt-1.5 text-sm font-medium text-red-700">{error}</p> : null}
      {option.type === "select" ? (
        <select
          value={selectedValue}
          onChange={(event) => onSelect(event.target.value)}
          className="mt-2.5 min-h-12 w-full rounded-control border border-slate-300 bg-white px-3.5 text-sm outline-none transition focus:border-slate-950 focus:ring-1 focus:ring-slate-950"
        >
          <option value="">{t("Choose {option}", { option: name.toLowerCase() })}</option>
          {choices.map((choice) => (
            <option key={choice.id} value={choice.id} disabled={isChoiceDisabled(choice.id)}>
              {t(choice.label)}{isChoiceDisabled(choice.id) ? ` (${t("unavailable")})` : ""}
            </option>
          ))}
        </select>
      ) : (
        <div className="mt-2.5 flex flex-wrap gap-2.5">
          {choices.map((choice) => {
            const isSelected = selectedValue === choice.id;
            const isDisabled = isChoiceDisabled(choice.id);
            const photo = photoOf?.get(choice.id);
            const swatch = option.type === "color" ? choice.colorHex : "";
            const look = photo ? "photo" : swatch ? "colour" : "word";
            return (
              <button
                key={choice.id}
                type="button"
                title={look === "word" ? undefined : t(choice.label)}
                aria-pressed={isSelected}
                aria-label={isDisabled ? t("{name} {choice}, unavailable", { name, choice: t(choice.label) }) : t("Select {name} {choice}", { name, choice: t(choice.label) })}
                disabled={isDisabled}
                onClick={() => onSelect(choice.id)}
                className={`relative transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2 disabled:cursor-not-allowed ${choiceClass[look]} ${isSelected ? chosenClass[look] : look === "colour" ? "border-transparent hover:border-slate-300" : isDisabled ? "border-slate-200 text-slate-400" : "border-slate-300 text-slate-800 hover:border-slate-950"}`}
              >
                {photo ? <StorePhoto src={photo} alt="" sizes="64px" loading="lazy" className={`h-full w-full object-cover ${isDisabled ? "opacity-40" : ""}`} /> : null}
                {look === "colour" ? <span aria-hidden="true" className={`block h-full w-full rounded-full border border-black/10 ${isDisabled ? "opacity-30" : ""}`} style={{ backgroundColor: swatch }} /> : null}
                {look === "word" ? choice.label : null}
                {/* Sold out: a thin line from corner to corner, as on a price tag. */}
                {isDisabled ? <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full text-slate-300"><path d="M0 100 100 0" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" /></svg> : null}
              </button>
            );
          })}
        </div>
      )}
      {note ? <p className="mt-2.5 text-sm text-slate-600">{note}</p> : null}
    </div>
  );
}

const choiceClass = {
  word: "min-h-11 min-w-12 rounded-control border bg-white px-4 text-sm",
  colour: "h-11 w-11 rounded-full border-2 p-1",
  photo: "h-20 w-16 overflow-hidden rounded-control border bg-white p-0.5"
};

const chosenClass = {
  word: "!border-brand-ink !bg-brand text-on-brand",
  colour: "border-slate-950",
  photo: "border-slate-950 ring-1 ring-inset ring-slate-950"
};
