"use client";

import { cssColor, type ProductChoice, type StoreType } from "@shoppilot/shared";
import { ChevronDown, X } from "lucide-react";
import { useId, useState } from "react";
import { PhotoChoice } from "../components/PhotosField";
import { RowButton, Toggle } from "../components/simpleForm";
import { countCombinations, isColorOption, isSizeOption, maxVariants, namedOption, newOption, photoOptionOf, splitList, syncVariants, withChoices, type ProductForm } from "./productData";
import type { ProductOption, ProductVariant } from "./types";

export const inputClass = "h-12 w-full min-w-0 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-base text-strong outline-none transition placeholder:text-zinc-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 sm:text-sm";
const suggestionClass = "min-h-10 rounded-full border border-zinc-700 px-3.5 text-sm text-zinc-300 transition hover:border-emerald-500 hover:text-strong";

const totalOf = (variants: ProductVariant[]) => variants.reduce((sum, variant) => sum + (variant.enabled ? variant.stock : 0), 0);

/** What to call a choice. A product from before the shop changed its kind keeps its own name. */
const labelOf = (option: ProductOption | undefined, asked: ProductChoice | null) => (!option || option.name === asked?.name || (/^colou?rs?$/i.test(option.name) && /^colou?r$/i.test(asked?.name ?? "")) ? asked?.plural ?? "" : option.name);

/** Sizes, colours and other choices, with the number of pieces for each. */
export function OptionsSection({ type, form, onChange }: { type: StoreType; form: ProductForm; onChange: (patch: Partial<ProductForm>) => void }) {
  const [problem, setProblem] = useState("");
  const [newName, setNewName] = useState<string | null>(null);
  const size = form.options.find(isSizeOption);
  const color = form.options.find((option) => isColorOption(option) && !isSizeOption(option));
  const others = form.options.filter((option) => option !== size && option !== color);
  const hasChoices = countCombinations(form.options) > 0;

  const setOptions = (options: ProductOption[], countEach = form.countEach) => {
    if (countEach && countCombinations(options) > maxVariants) {
      setProblem(`That would be more than ${maxVariants} different pieces. Please use fewer choices, or make two products.`);
      return;
    }
    setProblem("");
    const rows = countEach ? syncVariants(options, form.variants) : [];
    // Without rows there is one number again. It starts as what the rows had together.
    onChange({ options, countEach, variants: rows, ...(form.variants.length && !rows.length ? { stock: String(totalOf(form.variants)) } : {}) });
  };

  const setLabels = (option: ProductOption, labels: string[]) => {
    const next = withChoices(option, labels);
    const isNew = !form.options.includes(option);
    // Sizes come before colours, on this page and in the shop.
    if (isNew) setOptions(option.key === "size" ? [next, ...form.options] : size ? [...form.options.slice(0, form.options.indexOf(size) + 1), next, ...form.options.slice(form.options.indexOf(size) + 1)] : [next, ...form.options]);
    else setOptions(form.options.map((item) => (item === option ? next : item)).filter((item) => item !== next || labels.length > 0 || others.includes(option)));
  };

  const addOther = (name: string) => {
    if (!name.trim()) return;
    const option = namedOption(name.trim());
    const isTaken = form.options.some((item) => item.id === option.id);
    onChange({ options: [...form.options, isTaken ? newOption("other", name.trim()) : option] });
    setNewName(null);
  };
  const moreChoices = type.otherChoices.filter((name) => !form.options.some((option) => option.name.toLowerCase() === name.toLowerCase()));

  return (
    <div className="space-y-6">
      {type.size || size ? <ChoicesField label={labelOf(size, type.size)} option={size ?? newOption("size", type.size?.name)} asked={type.size} onChange={(labels) => setLabels(size ?? newOption("size", type.size?.name), labels)} /> : null}
      {type.color || color ? <ChoicesField label={labelOf(color, type.color)} option={color ?? newOption("color", type.color?.name)} asked={type.color} showColor onChange={(labels) => setLabels(color ?? newOption("color", type.color?.name), labels)} /> : null}
      {others.map((option) => (
        <div key={option.id}>
          <ChoicesField label={option.name} option={option} asked={null} onChange={(labels) => setLabels(option, labels)} />
          <button type="button" onClick={() => setOptions(form.options.filter((item) => item !== option))} className="mt-1 min-h-10 text-sm text-red-400 underline underline-offset-4">Remove {option.name}</button>
        </div>
      ))}

      {newName === null ? (
        <div>
          <p className="text-sm text-zinc-400">Can shoppers choose anything else?</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {moreChoices.map((name) => <button key={name} type="button" onClick={() => addOther(name)} className={suggestionClass}>+ {name}</button>)}
            <button type="button" onClick={() => setNewName("")} className={suggestionClass}>+ Something else</button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <input
            autoFocus
            aria-label="Name of the choice"
            placeholder={`For example: ${type.otherChoices[0] ?? "Kind"}`}
            maxLength={80}
            value={newName}
            onChange={(event) => setNewName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              addOther(newName);
            }}
            className={`${inputClass} flex-1 basis-48`}
          />
          <RowButton onClick={() => addOther(newName)}>Add</RowButton>
          <RowButton onClick={() => setNewName(null)}>Cancel</RowButton>
        </div>
      )}
      {problem ? <p role="alert" className="text-sm text-red-300">{problem}</p> : null}

      {hasChoices ? (
        <div className="space-y-4 border-t border-zinc-800 pt-5">
          <Toggle label="Count the pieces of each one" checked={form.countEach} onChange={(countEach) => setOptions(form.options, countEach)} />
          {form.countEach ? <StockRows form={form} onChange={(variants) => onChange({ variants })} /> : <p className="text-sm leading-6 text-zinc-400">You write one number for all of them together. The shop cannot tell when one of them is sold out.</p>}
        </div>
      ) : null}
    </div>
  );
}

function ChoicesField({ label, option, asked, showColor = false, onChange }: { label: string; option: ProductOption; asked: ProductChoice | null; showColor?: boolean; onChange: (labels: string[]) => void }) {
  const { suggestions = [], sets = [] } = asked ?? {};
  const id = useId();
  const [text, setText] = useState("");
  const labels = option.choices.map((choice) => choice.label);
  const has = (value: string) => labels.some((item) => item.toLowerCase() === value.toLowerCase());

  const add = (value: string) => {
    const fresh = splitList(value).map((item) => item.slice(0, 80)).filter((item) => !has(item));
    if (fresh.length) onChange([...labels, ...fresh].slice(0, 60));
    setText("");
  };

  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold text-zinc-300">{label}</label>
      {option.choices.length ? (
        <ul className="mb-3 flex flex-wrap gap-2">
          {option.choices.map((choice) => {
            const swatch = showColor ? choice.colorHex || cssColor(choice.label) : "";
            return (
              <li key={choice.id} className="inline-flex max-w-full items-center rounded-full border border-emerald-500/50 bg-emerald-500/10 pl-3.5 text-sm font-semibold text-strong">
                {swatch ? <span aria-hidden="true" style={{ backgroundColor: swatch }} className="mr-2 h-4 w-4 shrink-0 rounded-full border border-zinc-500" /> : null}
                <span className="truncate">{choice.label}</span>
                <button type="button" onClick={() => onChange(labels.filter((item) => item !== choice.label))} aria-label={`Remove ${choice.label}`} className="grid h-10 w-10 shrink-0 place-items-center text-zinc-400 hover:text-strong"><X className="h-4 w-4" /></button>
              </li>
            );
          })}
        </ul>
      ) : null}
      <div className="flex gap-2">
        <input
          id={id}
          value={text}
          placeholder={`Write a ${option.name.toLowerCase()}`}
          enterKeyHint="done"
          autoComplete="off"
          onChange={(event) => (/[,،\n]/.test(event.target.value) ? add(event.target.value) : setText(event.target.value))}
          onBlur={() => add(text)}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.preventDefault(); // Enter would save the whole product.
            add(text);
          }}
          className={inputClass}
        />
        <RowButton onClick={() => add(text)}>Add</RowButton>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {suggestions.filter((item) => !has(item)).map((item) => <button key={item} type="button" onClick={() => add(item)} className={suggestionClass}>+ {item}</button>)}
        {labels.length ? null : sets.map(([name, items]) => <button key={name} type="button" onClick={() => onChange(items)} className={suggestionClass}>+ {name}</button>)}
      </div>
    </div>
  );
}

function StockRows({ form, onChange }: { form: ProductForm; onChange: (variants: ProductVariant[]) => void }) {
  const [all, setAll] = useState("");
  const [openId, setOpenId] = useState("");
  const photoOption = photoOptionOf(form.options);
  const total = totalOf(form.variants);
  const update = (id: string, patch: Partial<ProductVariant>) => onChange(form.variants.map((variant) => (variant.id === id ? { ...variant, ...patch } : variant)));
  const hasValue = (variant: ProductVariant, valueId: string) => variant.optionValues.some((value) => value.optionId === photoOption?.id && value.valueId === valueId);
  const digits = (value: string) => Number(value.replace(/\D/g, "").slice(0, 7) || 0);
  const amount = (value: string) => (value.trim() === "" ? null : Math.max(0, Number(value)));

  return (
    <div className="space-y-5">
      <div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <p className="text-sm text-zinc-400"><strong className="text-lg font-semibold text-strong">{total}</strong> {total === 1 ? "piece" : "pieces"} in total</p>
          <div className="flex items-center gap-2">
            <input inputMode="numeric" aria-label="The same number for all" placeholder="For all" value={all} onChange={(event) => setAll(event.target.value.replace(/\D/g, ""))} className={`${inputClass} !h-11 !w-24`} />
            <RowButton disabled={!all} onClick={() => { onChange(form.variants.map((variant) => ({ ...variant, stock: digits(all) }))); setAll(""); }}>Fill in all</RowButton>
          </div>
        </div>
        {total === 0 ? <p className="mt-3 text-sm leading-6 text-amber-300">{Number(form.stock) > 0 ? `You had ${form.stock} in total. Please write how many of each one.` : "Please write how many you have of each one."} With 0 everywhere, the shop shows this product as sold out.</p> : null}
        <ul className="mt-3 divide-y divide-zinc-800 rounded-2xl border border-zinc-800">
          {form.variants.map((variant) => (
            <li key={variant.id} className="p-3 sm:px-4">
              <div className="flex items-center gap-3">
                <span className={`min-w-0 flex-1 break-words text-sm font-semibold ${variant.enabled ? "text-strong" : "text-zinc-500 line-through"}`}>{variant.title}</span>
                {variant.enabled ? <input inputMode="numeric" aria-label={`Pieces of ${variant.title}`} placeholder="0" value={variant.stock || ""} onChange={(event) => update(variant.id, { stock: digits(event.target.value) })} className={`${inputClass} !h-11 !w-20 text-center`} /> : <span className="text-sm text-zinc-500">Not for sale</span>}
                <button type="button" aria-expanded={openId === variant.id} aria-label={`More about ${variant.title}`} onClick={() => setOpenId(openId === variant.id ? "" : variant.id)} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-zinc-400 hover:bg-zinc-900 hover:text-strong"><ChevronDown className={`h-5 w-5 transition ${openId === variant.id ? "rotate-180" : ""}`} /></button>
              </div>
              {openId === variant.id ? (
                <div className="mt-3 grid gap-3 pb-2 sm:grid-cols-3">
                  <Small label="Its own price" placeholder="Same price" value={variant.price === null ? "" : String(variant.price)} onChange={(value) => update(variant.id, { price: amount(value) })} />
                  <Small label="Its own sale price" placeholder="None" value={variant.discountPrice === null ? "" : String(variant.discountPrice)} onChange={(value) => update(variant.id, { discountPrice: amount(value) })} />
                  <Small label="Its own code (SKU)" text placeholder="Made for you" value={variant.sku} onChange={(sku) => update(variant.id, { sku })} />
                  <div className="sm:col-span-3"><Toggle label="We sell this one" checked={variant.enabled} onChange={(enabled) => update(variant.id, { enabled })} /></div>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      </div>

      {photoOption && form.images.length > 1 ? (
        <div>
          <p className="text-sm font-semibold text-zinc-300">Photo for each {photoOption.name.toLowerCase()} (optional)</p>
          <p className="mt-1 text-sm leading-6 text-zinc-400">The shop shows this photo when a shopper chooses it.</p>
          <ul className="mt-3 space-y-3">
            {photoOption.choices.map((choice) => (
              <li key={choice.id} className="flex items-center gap-3">
                <span className="w-24 shrink-0 truncate text-sm text-strong">{choice.label}</span>
                <PhotoChoice label={`Photo for ${choice.label}`} photos={form.images} value={form.variants.find((variant) => hasValue(variant, choice.id))?.image ?? ""} onChange={(image) => onChange(form.variants.map((variant) => (hasValue(variant, choice.id) ? { ...variant, image } : variant)))} />
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function Small({ label, value, placeholder, text = false, onChange }: { label: string; value: string; placeholder: string; text?: boolean; onChange: (value: string) => void }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm text-zinc-400">{label}</span>
      <input type={text ? "text" : "number"} min={0} step="any" value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} className={`${inputClass} !h-11`} />
    </label>
  );
}
