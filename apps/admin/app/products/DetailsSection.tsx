"use client";

import { RowButton } from "../components/simpleForm";
import { inputClass } from "./OptionsSection";
import { slugify } from "./productData";
import type { ProductAttributeValue } from "./types";

const suggestions = ["Fabric", "Fit", "Length", "Care", "Made in"];

const textOf = (attribute: ProductAttributeValue) => (Array.isArray(attribute.value) ? attribute.value.join(", ") : attribute.value === null || attribute.value === undefined ? "" : String(attribute.value));

/** Facts about the product, such as "Fabric: Lawn". */
export function DetailsSection({ attributes, onChange }: { attributes: ProductAttributeValue[]; onChange: (attributes: ProductAttributeValue[]) => void }) {
  const update = (index: number, patch: Partial<ProductAttributeValue>) => onChange(attributes.map((attribute, at) => (at === index ? { ...attribute, ...patch } : attribute)));
  const add = (label: string) => {
    const id = `detail-${Date.now().toString(36)}`;
    onChange([...attributes, { id, key: slugify(label) || id, label, type: "text", groupLabel: "General", value: "", measurement: null, unit: "", showOnStorefront: true, useForVariants: false, order: attributes.length, source: "custom" }]);
  };

  return (
    <div>
      <p className="text-sm font-semibold text-zinc-300">Facts about the product</p>
      <p className="mt-1 text-sm leading-6 text-zinc-400">Shown as a small table on the product page. For example: Fabric, Lawn.</p>
      <ul className="mt-3 space-y-3">
        {attributes.map((attribute, index) => (
          <li key={attribute.id} className="grid gap-2 rounded-xl border border-zinc-800 p-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto] sm:border-0 sm:p-0">
            <input aria-label="Name of the fact" placeholder="Name" maxLength={120} value={attribute.label} onChange={(event) => update(index, { label: event.target.value, key: slugify(event.target.value) || attribute.id })} className={inputClass} />
            <Value attribute={attribute} onChange={(patch) => update(index, patch)} />
            <RowButton danger onClick={() => onChange(attributes.filter((_, at) => at !== index))}>Remove</RowButton>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap gap-2">
        {suggestions.filter((label) => !attributes.some((attribute) => attribute.label.toLowerCase() === label.toLowerCase())).map((label) => <button key={label} type="button" onClick={() => add(label)} className="min-h-10 rounded-full border border-zinc-700 px-3.5 text-sm text-zinc-300 transition hover:border-emerald-500 hover:text-white">+ {label}</button>)}
        <button type="button" onClick={() => add("")} className="min-h-10 rounded-full border border-zinc-700 px-3.5 text-sm text-zinc-300 transition hover:border-emerald-500 hover:text-white">+ Something else</button>
      </div>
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
  const read = (value: string) => (attribute.type === "number" ? (value === "" ? "" : Number(value)) : attribute.type === "multiSelect" ? value.split(",").map((item) => item.trimStart()) : value);
  return <input type={attribute.type === "number" ? "number" : "text"} step="any" aria-label={`Answer for ${name}`} placeholder="Answer" maxLength={1000} value={textOf(attribute)} onChange={(event) => onChange({ value: read(event.target.value) })} className={inputClass} />;
}
