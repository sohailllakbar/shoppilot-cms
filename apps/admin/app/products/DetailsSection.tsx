"use client";

import type { ProductFact } from "@shoppilot/shared";
import { Check } from "lucide-react";
import { useId, useState } from "react";
import { Area, Input, RowButton } from "../components/simpleForm";
import { inputClass } from "./OptionsSection";
import { slugify } from "./productData";
import type { ProductAttributeValue } from "./types";

const ownSuggestions = ["Made in", "Warranty"];
const suggestionClass = "min-h-10 rounded-full border border-zinc-700 px-3.5 text-sm text-zinc-300 transition hover:border-emerald-500 hover:text-strong";
const savedAs = { text: "text", choice: "select", choices: "multiSelect", long: "textarea", yes: "boolean" } as const;

export const textOf = ({ value }: ProductAttributeValue) => (Array.isArray(value) ? value.join(", ") : value === null || value === undefined ? "" : value === true ? "Yes" : value === false ? "No" : String(value));

/** The questions of this kind of shop, and whatever else the owner wants to say. Only answered ones are saved. */
export function DetailsSection({ facts: questions, attributes, onChange }: { facts: ProductFact[]; attributes: ProductAttributeValue[]; onChange: (attributes: ProductAttributeValue[]) => void }) {
  // A number with a unit, saved earlier under the same name, stays as it is.
  const facts = questions.filter((fact) => !attributes.some((attribute) => attribute.key === fact.key && attribute.type === "measurement"));
  const answerTo = (fact: ProductFact) => attributes.find((attribute) => attribute.key === fact.key);
  const own = attributes.filter((attribute) => !facts.some((fact) => fact.key === attribute.key));
  const update = (id: string, patch: Partial<ProductAttributeValue>) => onChange(attributes.map((attribute) => (attribute.id === id ? { ...attribute, ...patch } : attribute)));

  const answer = (fact: ProductFact, value: ProductAttributeValue["value"]) => {
    const isEmpty = value === null || value === "" || (Array.isArray(value) && !value.length);
    const next: ProductAttributeValue = { id: `fact-${fact.key}`, groupLabel: "", measurement: null, unit: "", showOnStorefront: true, useForVariants: false, order: 0, source: "custom", ...answerTo(fact), key: fact.key, label: fact.label, type: savedAs[fact.kind], value };
    // The store shows them in the order of the questions, with the owner's own facts below.
    onChange([...facts.flatMap((other) => (other.key === fact.key ? (isEmpty ? [] : [next]) : answerTo(other) ?? [])), ...own]);
  };
  const add = (label: string) => {
    const id = `detail-${Date.now().toString(36)}`;
    onChange([...attributes, { id, key: slugify(label) || id, label, type: "text", groupLabel: "", value: "", measurement: null, unit: "", showOnStorefront: true, useForVariants: false, order: attributes.length, source: "custom" }]);
  };

  return (
    <div className="space-y-7">
      <div className="grid gap-x-5 gap-y-7 sm:grid-cols-2">
        {facts.map((fact) => {
          const given = answerTo(fact);
          if (fact.kind === "text") return <Input key={fact.key} label={fact.label} hint={fact.hint} placeholder={fact.example ? `For example: ${fact.example}` : undefined} value={given ? textOf(given) : ""} onChange={(value) => answer(fact, value)} />;
          if (fact.kind === "long") return <div key={fact.key} className="sm:col-span-2"><Area label={fact.label} hint={fact.hint} placeholder={fact.example ? `For example: ${fact.example}` : undefined} value={given ? textOf(given) : ""} onChange={(value) => answer(fact, value)} /></div>;
          return <Chips key={fact.key} fact={fact} value={given?.value ?? null} onChange={(value) => answer(fact, value)} />;
        })}
      </div>

      <div className={facts.length ? "border-t border-zinc-800 pt-6" : ""}>
        <p className="text-sm font-semibold text-zinc-300">Anything else to say?</p>
        {own.length ? (
          <ul className="mt-3 space-y-3">
            {own.map((attribute) => (
              <li key={attribute.id} className="grid gap-2 rounded-xl border border-zinc-800 p-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto] sm:border-0 sm:p-0">
                <input aria-label="Name of the fact" placeholder="Name" maxLength={120} value={attribute.label} onChange={(event) => update(attribute.id, { label: event.target.value, key: ownKey(event.target.value, attribute, facts) })} className={inputClass} />
                <Value attribute={attribute} onChange={(patch) => update(attribute.id, patch)} />
                <RowButton danger onClick={() => onChange(attributes.filter((item) => item !== attribute))}>Remove</RowButton>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="mt-3 flex flex-wrap gap-2">
          {ownSuggestions.filter((label) => !attributes.some((attribute) => attribute.label.toLowerCase() === label.toLowerCase()) && !facts.some((fact) => fact.label === label)).map((label) => <button key={label} type="button" onClick={() => add(label)} className={suggestionClass}>+ {label}</button>)}
          <button type="button" onClick={() => add("")} className={suggestionClass}>+ Something else</button>
        </div>
      </div>
    </div>
  );
}

/** While somebody types "Metal", the row must not jump up to the question "Metal". */
const ownKey = (label: string, attribute: ProductAttributeValue, facts: ProductFact[]) => {
  const key = slugify(label) || attribute.id;
  return facts.some((fact) => fact.key === key) ? `own-${key}` : key;
};

/** Answers to tap, and room for the owner's own words. */
function Chips({ fact, value, onChange }: { fact: ProductFact; value: ProductAttributeValue["value"]; onChange: (value: ProductAttributeValue["value"]) => void }) {
  const id = useId();
  const [text, setText] = useState<string | null>(null);
  const isMany = fact.kind === "choices";
  const given = value === null || value === undefined ? [] : (Array.isArray(value) ? value : [value]).map((item) => (item === true ? "Yes" : item === false ? "No" : String(item))).filter(Boolean);
  const known = fact.kind === "yes" ? ["Yes", "No"] : fact.suggestions ?? [];
  const same = (first: string, second: string) => first.toLowerCase() === second.toLowerCase();
  const shown = [...known, ...given.filter((item) => !known.some((other) => same(other, item)))];

  const toggle = (item: string) => {
    const isOn = given.some((other) => same(other, item));
    if (fact.kind === "yes") return onChange(isOn ? null : item === "Yes");
    if (!isMany) return onChange(isOn ? "" : item);
    onChange(isOn ? given.filter((other) => !same(other, item)) : [...given, item]);
  };
  const addOwn = () => {
    const words = (text ?? "").trim();
    if (words && !given.some((other) => same(other, words))) onChange(isMany ? [...given, words] : words);
    setText(null);
  };

  return (
    <div role="group" aria-labelledby={id} className="min-w-0 sm:col-span-2">
      <p id={id} className="text-sm font-semibold text-zinc-300">{fact.label}{isMany ? <span className="ml-2 font-normal text-zinc-500">Choose all that fit</span> : null}</p>
      <div className="mt-2.5 flex flex-wrap gap-2">
        {shown.map((item) => {
          const isOn = given.some((other) => same(other, item));
          return (
            <button key={item} type="button" aria-pressed={isOn} onClick={() => toggle(item)} className={`inline-flex min-h-10 max-w-full items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-left text-sm transition ${isOn ? "border-emerald-500 bg-emerald-500/15 font-semibold text-strong" : "border-zinc-700 text-zinc-300 hover:border-emerald-500 hover:text-strong"}`}>
              {isOn ? <Check aria-hidden="true" className="h-4 w-4 shrink-0 text-emerald-400" /> : null}
              {item}
            </button>
          );
        })}
        {fact.kind === "yes" || text !== null ? null : <button type="button" onClick={() => setText("")} className="min-h-10 px-2 text-sm text-zinc-400 underline underline-offset-4 hover:text-strong">Something else</button>}
      </div>
      {text === null ? null : (
        <div className="mt-3 flex gap-2">
          <input
            autoFocus
            aria-label={`Your own words for ${fact.label}`}
            maxLength={120}
            value={text}
            onChange={(event) => setText(event.target.value)}
            onBlur={() => text.trim() && addOwn()}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault(); // Enter would save the whole product.
              addOwn();
            }}
            className={inputClass}
          />
          <RowButton onClick={addOwn}>{text.trim() ? "Add" : "Cancel"}</RowButton>
        </div>
      )}
      {fact.hint ? <p className="mt-2 text-sm leading-6 text-zinc-400">{fact.hint}</p> : null}
    </div>
  );
}

/** New facts are plain text. Facts of another type, saved earlier, keep their type. */
function Value({ attribute, onChange }: { attribute: ProductAttributeValue; onChange: (patch: Partial<ProductAttributeValue>) => void }) {
  const name = attribute.label || "this fact";
  if (attribute.type === "boolean") {
    return (
      <select aria-label={`Answer for ${name}`} value={String(attribute.value === true)} onChange={(event) => onChange({ value: event.target.value === "true" })} className={inputClass}>
        <option value="true">Yes</option>
        <option value="false">No</option>
      </select>
    );
  }
  if (attribute.type === "measurement") {
    const measurement = attribute.measurement ?? { value: 0, unit: attribute.unit || "cm" };
    return (
      <div className="grid grid-cols-[minmax(0,1fr)_5rem] gap-2">
        <input type="number" step="any" aria-label={`Number for ${name}`} value={measurement.value} onChange={(event) => onChange({ measurement: { ...measurement, value: Number(event.target.value) } })} className={inputClass} />
        <input aria-label={`Unit for ${name}`} maxLength={30} value={measurement.unit} onChange={(event) => onChange({ unit: event.target.value, measurement: { ...measurement, unit: event.target.value } })} className={inputClass} />
      </div>
    );
  }
  if (attribute.type === "textarea") return <textarea rows={3} aria-label={`Answer for ${name}`} maxLength={4000} value={textOf(attribute)} onChange={(event) => onChange({ value: event.target.value })} className={`${inputClass} !h-auto py-3 leading-6`} />;
  const read = (value: string) => (attribute.type === "number" ? (value === "" ? "" : Number(value)) : attribute.type === "multiSelect" ? value.split(",").map((item) => item.trimStart()) : value);
  return <input type={attribute.type === "number" ? "number" : "text"} step="any" aria-label={`Answer for ${name}`} placeholder="Answer" maxLength={1000} value={textOf(attribute)} onChange={(event) => onChange({ value: read(event.target.value) })} className={inputClass} />;
}
