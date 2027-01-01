"use client";

import {
  buildInitialSelectedOptions,
  buildSelectedOptionSnapshots,
  firstMissingOption,
  hasVariantMatrix,
  isChoiceUnavailable,
  needsOptionChoice,
  normalizeProductOptions,
  optionLabel,
  personalTextId,
  resolveVariantForSelection,
  selectOption, say
} from "@shoppilot/shared";
import { Check, Minus, Plus, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ListState, SearchBox } from "../../components/listParts";
import { Input } from "../../components/simpleForm";
import { SmallPhoto } from "../../components/SmallPhoto";
import { useData } from "../../lib/useData";
import { useMoney } from "../../lib/useMoney";
import type { Product, ProductListResponse } from "../../products/types";
import { addLine, roomFor, type Line } from "./byHand";

const lowest = (price: number, lower?: number | null) => (lower !== null && lower !== undefined && lower < price ? lower : price);
/** What one piece costs now, in this size when it has a price of its own. The server has the last word. */
const priceOf = (product: Product, variant?: { price?: number | null; discountPrice?: number | null } | null) =>
  variant?.price ? lowest(variant.price, variant.discountPrice) : lowest(product.price, variant?.discountPrice ?? product.discountPrice);

type ChooseProps = { lines: Line[]; onChange: (lines: Line[]) => void };

/** Finds a product, asks for its size only when it has one, and keeps the list open for the next. */
export function ChooseProducts({ lines, onChange }: ChooseProps) {
  const [search, setSearch] = useState("");
  const [opened, setOpened] = useState("");
  // A new, empty search box after each product.
  const [round, setRound] = useState(0);
  const chosen = useRef<HTMLDivElement>(null);
  // The list has gone with the last tap, so the eye and a screen reader go to what is in the order now.
  useEffect(() => {
    if (round) chosen.current?.focus();
  }, [round]);
  const { data, error, isLoading, mutate } = useData<ProductListResponse>(`/api/products?page=1&limit=${search ? 12 : 6}&isActive=true${search ? `&search=${encodeURIComponent(search)}` : "&sort=newest"}`);
  const products = data?.items ?? [];
  const add = (line: Line) => {
    onChange(addLine(lines, line));
    setOpened("");
    setSearch("");
    setRound((now) => now + 1);

  };

  return (
    <div className="space-y-4">
      <div ref={chosen} tabIndex={-1} className="scroll-mt-24 outline-none empty:hidden">{lines.length ? <Lines lines={lines} onChange={onChange} /> : null}</div>
      <SearchBox key={round} label={lines.length ? "Find another product" : "Find a product"} placeholder={lines.length ? "One more product?" : say("Name, code or colour")} onSearch={(next) => { setSearch(next); setOpened(""); }} />
      {/* Once something is chosen, the page stays short on a phone: the customer comes next. */}
      {lines.length && !search ? null : <ListState error={error} problem="The products could not load. Please try again." onRetry={() => void mutate()} isLoading={!data} isChanging={isLoading} isEmpty={!products.length} empty={search ? `No product found for “${search}”.` : "Your store has no products yet. Add one first."}>
        {!search ? <p className="mb-2 text-sm text-zinc-400">Your newest products</p> : null}
        <ul className="divide-y divide-zinc-800 overflow-hidden rounded-2xl border border-zinc-800">
          {products.map((product) => <ProductRow key={product._id} product={product} lines={lines} isOpen={opened === product._id} onOpen={() => setOpened((now) => (now === product._id ? "" : product._id))} onAdd={add} />)}
        </ul>
      </ListState>}
    </div>
  );
}

type RowProps = { product: Product; lines: Line[]; isOpen: boolean; onOpen: () => void; onAdd: (line: Line) => void };

function ProductRow({ product, lines, isOpen, onOpen, onAdd }: RowProps) {
  const { formatMoney } = useMoney();
  const mine = lines.filter((line) => line.product === product._id).reduce((sum, line) => sum + line.quantity, 0);
  const mustChoose = needsOptionChoice(product) || Boolean(product.personalText?.label);
  const isGone = product.stock <= 0 || (!mustChoose && mine >= product.stock);
  const whole: Line = { product: product._id, name: product.name, image: product.images[0] ?? "", price: priceOf(product), stock: product.stock, quantity: 1, selectedOptions: [], variantId: "" };

  return (
    <li>
      <button type="button" disabled={isGone} aria-expanded={mustChoose ? isOpen : undefined} onClick={() => (mustChoose ? onOpen() : onAdd(whole))} className="flex min-h-16 w-full items-center gap-3 px-3 py-2 text-left transition hover:bg-zinc-900 focus-visible:bg-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-300 disabled:opacity-50 sm:px-4">
        <SmallPhoto src={product.images[0]} className="h-14 w-11 rounded-lg" />
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 break-words text-sm font-semibold leading-5 text-strong">{product.name}</span>
          <span className="block text-sm leading-6 text-zinc-400">{formatMoney(priceOf(product))} · {product.stock > 0 ? `${product.stock} left` : "Sold out"}</span>
        </span>
        {mine ? <span className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-300"><Check aria-hidden="true" className="h-4 w-4" />{mine}</span> : null}
        <Plus aria-hidden="true" className={`h-5 w-5 shrink-0 text-emerald-400 transition ${isOpen ? "rotate-45" : ""}`} />
      </button>
      {isOpen ? <ChooseSize product={product} lines={lines} start={whole} onAdd={onAdd} /> : null}
    </li>
  );
}

function ChooseSize({ product, lines, start, onAdd }: { product: Product; lines: Line[]; start: Line; onAdd: (line: Line) => void }) {
  const { formatMoney } = useMoney();
  const options = normalizeProductOptions(product);
  const [selected, setSelected] = useState(() => buildInitialSelectedOptions(options));
  const [text, setText] = useState("");
  const chosen = buildSelectedOptionSnapshots(options, selected);
  const variant = resolveVariantForSelection(product, chosen);
  const missing = firstMissingOption(options, selected);
  const own = product.personalText;
  const words = text.trim();
  const line: Line = {
    ...start,
    image: variant?.image || start.image,
    price: priceOf(product, variant),
    stock: variant?.stock ?? product.stock,
    variantId: variant?.id ?? "",
    selectedOptions: [...chosen, ...(own?.label && words ? [{ optionId: personalTextId, optionLabel: own.label, valueId: "text", valueLabel: words }] : [])]
  };
  const left = roomFor(lines, line);
  const problem = missing ? `Choose a ${optionLabel(missing.name).toLowerCase()}` : hasVariantMatrix(product) && options.length && !variant ? "This one does not exist" : own?.isRequired && !words ? `Write: ${own.label}` : left < 1 ? (line.stock > 0 ? "All of these are in the order" : "Sold out") : "";

  return (
    <div className="space-y-4 border-t border-zinc-800 bg-zinc-900/50 p-4">
      {options.map((option) => (
        <fieldset key={option.id}>
          <legend className="mb-2 text-sm font-semibold capitalize text-zinc-300">{optionLabel(option.name)}</legend>
          <div className="flex flex-wrap gap-2">
            {option.choices.filter((choice) => choice.enabled).map((choice) => {
              const isOn = selected[option.id] === choice.id;
              const isOff = isChoiceUnavailable(product, options, selected, option.id, choice.id);
              return (
                <button key={choice.id} type="button" aria-pressed={isOn} disabled={isOff} onClick={() => setSelected((now) => selectOption(product, options, now, option.id, choice.id))} className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:cursor-not-allowed disabled:line-through disabled:opacity-50 ${isOn ? "border-emerald-500 bg-emerald-500 text-zinc-950" : "border-zinc-700 text-zinc-200 hover:border-zinc-500"}`}>
                  {choice.colorHex ? <span aria-hidden="true" style={{ backgroundColor: choice.colorHex }} className="own-colours h-4 w-4 rounded-full border border-zinc-500" /> : null}
                  {choice.label}
                </button>
              );
            })}
          </div>
        </fieldset>
      ))}
      {own?.label ? <Input label={`${own.label}${own.isRequired ? "" : " (if wanted)"}`} value={text} onChange={(next) => setText(next.slice(0, own.maxLength))} hint={`Up to ${own.maxLength} letters`} /> : null}
      <button type="button" disabled={Boolean(problem)} onClick={() => onAdd(line)} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 disabled:bg-zinc-800 disabled:text-zinc-400 sm:w-auto">
        {problem || `Add for ${formatMoney(line.price)}`}
      </button>
      {!problem && left < 6 ? <p className="text-sm text-amber-300">Only {left} left.</p> : null}
    </div>
  );
}

const step = "grid h-11 w-11 place-items-center text-zinc-200 transition hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-300 disabled:opacity-40";

function Lines({ lines, onChange }: ChooseProps) {
  const { formatMoney } = useMoney();
  const setQuantity = (line: Line, quantity: number) => onChange(quantity < 1 ? lines.filter((each) => each !== line) : lines.map((each) => (each === line ? { ...line, quantity } : each)));

  return (
    <ul aria-label="In this order" className="divide-y divide-zinc-800 rounded-2xl border border-emerald-500/40 bg-emerald-500/5">
      {lines.map((line) => {
        const words = line.selectedOptions.map(({ valueLabel }) => valueLabel).join(", ");
        const name = words ? `${line.name}, ${words}` : line.name;
        return (
          <li key={`${line.product}-${words}`} className="flex flex-wrap items-center gap-3 p-3 sm:px-4">
            <SmallPhoto src={line.image} className="h-14 w-11 rounded-lg" />
            <span className="min-w-0 flex-1 basis-32">
              <span className="block break-words text-sm font-semibold leading-5 text-strong">{line.name}</span>
              {words ? <span className="block break-words text-sm leading-6 text-zinc-300">{words}</span> : null}
              <span className="block text-sm leading-6 text-zinc-400">{formatMoney(line.price * line.quantity)}</span>
            </span>
            <span role="group" aria-label={`How many: ${name}`} className="flex items-center overflow-hidden rounded-xl border border-zinc-700 bg-zinc-950">
              <button type="button" aria-label={line.quantity === 1 ? `Take out ${name}` : `One less: ${name}`} onClick={() => setQuantity(line, line.quantity - 1)} className={step}>{line.quantity === 1 ? <X aria-hidden="true" className="h-4 w-4" /> : <Minus aria-hidden="true" className="h-4 w-4" />}</button>
              <span aria-live="polite" className="min-w-8 text-center text-base font-semibold text-strong">{line.quantity}</span>
              <button type="button" aria-label={`One more: ${name}`} disabled={line.quantity >= roomFor(lines, line)} onClick={() => setQuantity(line, line.quantity + 1)} className={step}><Plus aria-hidden="true" className="h-4 w-4" /></button>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
