import { lowestPrice, priceNow, setSaving, t } from "@shoppilot/shared";
import { useState } from "react";
import { Link } from "react-router-dom";
import { addSeveralToBag } from "../lib/bag";
import { notifyCartAdded, notifyCartUpdated } from "../lib/bagEvents";
import { buildInitialSelectedOptions, buildSelectedOptionSnapshots, firstMissingOption, hasVariantMatrix, isChoiceUnavailable, normalizeProductOptions, optionLabel, personalTextChoice, resolveVariantForSelection, selectOption } from "../lib/productOptions";
import { formatMoney, productImage, type Product, type ProductSet } from "../lib/storefront";
import { PersonalTextField } from "./PersonalTextField";
import { StorePhoto } from "./StorePhoto";
import { Notice, SelectField } from "./TextField";

type Chosen = Record<string, string>;
/** The product whose page this is: its size is chosen in one place, and shown in both. */
type CurrentProduct = { id: string; selected: Chosen; onSelect: (optionId: string, valueId: string) => void; ownText: string; onOwnText: (text: string) => void };

/** Products that cost less together, each with its size, and one button for all of them. */
type SetBoxProps = {
  set: ProductSet;
  currency: string;
  current?: CurrentProduct;
  /** On the page with all sets: photos beside each other first. */
  isLarge?: boolean;
  /** Only things to buy at once, such as a routine: they cost together what they cost one by one. */
  isPlain?: boolean;
  /** A line above and below the name of a product. */
  notes?: Record<string, { above: string; below: string }>;
};

export function SetBox({ set, currency, current, isLarge = false, isPlain = false, notes = {} }: SetBoxProps) {
  const [chosen, setChosen] = useState<Record<string, Chosen>>(() => Object.fromEntries(set.products.map((product) => [product._id, buildInitialSelectedOptions(normalizeProductOptions(product))])));
  const [texts, setTexts] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<{ product: string; text: string } | null>(null);

  const parts = set.products.map((product) => {
    const isCurrent = current?.id === product._id;
    const options = normalizeProductOptions(product);
    const selected = (isCurrent ? current.selected : chosen[product._id]) ?? {};
    const snapshots = buildSelectedOptionSnapshots(options, selected);
    const variant = resolveVariantForSelection(product, snapshots);
    const lowest = lowestPrice(product);
    return {
      product,
      options,
      selected,
      snapshots,
      variant,
      lowest,
      price: variant || !hasVariantMatrix(product) ? priceNow(product, variant) : lowest,
      text: (isCurrent ? current.ownText : texts[product._id]) ?? "",
      select: (optionId: string, valueId: string) => {
        setError(null);
        if (isCurrent) current.onSelect(optionId, valueId);
        else setChosen((before) => ({ ...before, [product._id]: selectOption(product, options, before[product._id] ?? {}, optionId, valueId) }));
      },
      write: (text: string) => {
        setError(null);
        if (isCurrent) current.onOwnText(text);
        else setTexts((before) => ({ ...before, [product._id]: text }));
      }
    };
  });
  const apart = parts.reduce((sum, part) => sum + part.price, 0);
  const saving = isPlain ? 0 : setSaving(set, parts);
  // A set that a sale has overtaken saves nothing any more.
  if (saving <= 0 && !isPlain) return null;
  const count = parts.length;

  const problemOf = ({ product, options, selected, variant, text }: (typeof parts)[number]) => {
    const missing = firstMissingOption(options, selected);
    if (missing) return t("Please choose a {option} for {name}.", { option: t(optionLabel(missing.name)).toLowerCase(), name: product.name });
    if (hasVariantMatrix(product) && (!variant || variant.stock <= 0)) return t("{name} is not available like this. Please choose another one.", { name: product.name });
    if (product.personalText?.isRequired && !text.trim()) return t("Please write the text for {name}.", { name: product.name });
    return "";
  };

  const addAll = async () => {
    const wrong = parts.find((part) => problemOf(part));
    if (wrong) return setError({ product: wrong.product._id, text: problemOf(wrong) });
    setError(null);
    setIsSaving(true);
    try {
      await addSeveralToBag(parts.map(({ product, snapshots, variant, text, price }) => ({
        item: { product: product._id, quantity: 1, selectedOptions: [...snapshots, ...personalTextChoice(product.personalText, text)], selectedVariantId: variant?.id ?? "" },
        about: { name: product.name, price }
      })));
      notifyCartUpdated();
      notifyCartAdded();
    } catch (cause) {
      setError({ product: "", text: cause instanceof Error ? cause.message : t("We could not add this to your bag. Please try again.") });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section aria-label={isPlain ? set.name : t("Set: {name}", { name: set.name })} className={`flex flex-col rounded-box border border-slate-300 bg-page p-4 sm:p-5 ${isLarge ? "h-full sm:p-6" : "mt-7"}`}>
      <div className="flex items-start justify-between gap-4">
        <h2 className={isLarge ? "heading text-xl sm:text-2xl" : "text-[15px] font-semibold leading-6 text-slate-950"}>{set.name}</h2>
        {isPlain ? null : <p className="shrink-0 rounded-full bg-red-50 px-3 py-1 text-sm font-medium leading-5 text-red-700">{t("Save {amount}", { amount: formatMoney(saving, currency) })}</p>}
      </div>

      {isLarge ? (
        <div aria-hidden="true" className="mt-5 grid gap-2" style={{ gridTemplateColumns: `repeat(${Math.min(count, 3)}, minmax(0, 1fr))` }}>
          {parts.slice(0, 3).map(({ product, variant }) => (
            <Link key={product._id} to={`/products/${product.slug}`} tabIndex={-1} className="block">
              <StorePhoto src={variant?.image || productImage(product)} widths={[240, 480]} defaultWidth={480} sizes="(min-width: 1024px) 200px, 30vw" alt="" loading="lazy" className="aspect-[4/5] w-full rounded-thumb bg-photo-ground object-cover" />
            </Link>
          ))}
        </div>
      ) : null}

      <ul className="mt-3 flex-1 divide-y divide-slate-200">
        {parts.map(({ product, options, selected, variant, price, text, select, write }) => (
          <li key={product._id} className="py-3.5">
            <div className="flex items-center gap-3.5">
              {isLarge ? null : (
                <Link to={`/products/${product.slug}`} tabIndex={-1} aria-hidden="true" className="block w-14 shrink-0">
                  <StorePhoto src={variant?.image || productImage(product)} widths={[160, 320]} defaultWidth={160} sizes="56px" alt="" loading="lazy" className="aspect-[4/5] w-full rounded-thumb bg-photo-ground object-cover" />
                </Link>
              )}
              <div className="min-w-0 flex-1">
                {notes[product._id]?.above ? <p className="text-[13px] font-medium leading-5 text-slate-600">{notes[product._id]?.above}</p> : null}
                <div className="flex items-baseline justify-between gap-4">
                {current?.id === product._id ? <p className="text-sm leading-5 text-slate-950">{product.name}<span className="block text-slate-600">{t("This product")}</span></p> : <Link to={`/products/${product.slug}`} className="py-1 text-sm leading-5 text-slate-950 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">{product.name}</Link>}
                <p className="shrink-0 text-sm text-slate-700">{formatMoney(price, currency)}</p>
                </div>
                {notes[product._id]?.below ? <p className="text-[13px] leading-5 text-slate-600">{notes[product._id]?.below}</p> : null}
              </div>
            </div>
            {options.length ? (
              <div className={`mt-3 grid gap-2.5 ${options.length > 1 ? "grid-cols-2" : ""}`}>
                {options.map((option) => (
                  <SelectField
                    key={option.id}
                    label={`${t(optionLabel(option.name))}${option.required ? "" : ` (${t("optional")})`}`}
                    placeholder={t("Choose")}
                    value={selected[option.id] ?? ""}
                    onChange={(value) => select(option.id, value)}
                    options={option.choices.filter((choice) => choice.enabled).map((choice) => {
                      const isGone = isChoiceUnavailable(product, options, selected, option.id, choice.id);
                      return [choice.id, isGone ? `${t(choice.label)}, ${t("sold out")}` : t(choice.label), isGone] as const;
                    })}
                  />
                ))}
              </div>
            ) : null}
            {product.personalText?.isRequired ? <div className="mt-2.5"><PersonalTextField offer={product.personalText} value={text} onChange={write} problem="" /></div> : null}
            {error?.product === product._id ? <p role="alert" className="mt-2 text-sm leading-5 text-red-700">{error.text}</p> : null}
          </li>
        ))}
      </ul>

      <div className="border-t border-slate-200 pt-4">
        <p className="flex flex-wrap items-baseline justify-between gap-x-4">
          <span className="text-sm text-slate-600">{count === 1 ? t("Price") : t("All {count} together", { count })}</span>
          <span className="flex items-baseline gap-2.5">{isPlain ? null : <s className="text-sm text-slate-500"><span className="sr-only">{t("One by one:")} </span>{formatMoney(apart, currency)}</s>}<span className="heading text-xl text-slate-950">{formatMoney(apart - saving, currency)}</span></span>
        </p>
        {error && !error.product ? <div className="mt-3"><Notice tone="bad">{error.text}</Notice></div> : null}
        <button type="button" disabled={isSaving} onClick={() => void addAll()} className={`btn mt-3.5 w-full ${isLarge || isPlain ? "btn-primary" : "btn-outline"}`}>{isSaving ? t("Adding…") : count === 1 ? t("Add to bag") : count === 2 ? t("Add both to bag") : t("Add all {count} to bag", { count })}</button>
      </div>
    </section>
  );
}

/** Which products are in one of these sets already, so they are not offered a second time below. */
export const productsInSets = (sets: ProductSet[]) => new Set(sets.flatMap((set) => set.products.map((product: Product) => product._id)));
