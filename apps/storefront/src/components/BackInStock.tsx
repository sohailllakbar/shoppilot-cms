import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { hasVariantMatrix, optionLabel, type NormalizedProductOption } from "../lib/productOptions";
import { requestStorefrontApi, type Product } from "../lib/storefront";

const fieldClass = "min-h-12 w-full rounded-md border border-slate-300 bg-white px-4 text-base outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10 sm:text-sm";

/** For what is sold out, now or in one size only: the shopper leaves a number, and the store writes when it is back. */
export function BackInStock({ product, options, selected }: { product: Product; options: NormalizedProductOption[]; selected: Record<string, string> }) {
  const id = useId();
  const hasVariants = hasVariantMatrix(product);
  const soldOutVariants = (product.variants ?? []).filter((variant) => variant.enabled !== false && variant.stock <= 0);
  const isAllSoldOut = hasVariants ? !product.variants?.some((variant) => variant.enabled !== false && variant.stock > 0) : product.stock <= 0;
  const [isOpen, setIsOpen] = useState(false);
  const [variantId, setVariantId] = useState("");
  const [choices, setChoices] = useState<Record<string, string>>({});
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");
  const [answer, setAnswer] = useState("");
  const firstFieldRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) firstFieldRef.current?.querySelector<HTMLElement>("select, input")?.focus();
  }, [isOpen]);

  if (hasVariants ? !soldOutVariants.length : !isAllSoldOut) return null;
  if (answer) return <p role="status" className="mt-4 rounded-box bg-emerald-50 px-4 py-3 text-sm font-medium leading-6 text-emerald-900">{answer}</p>;

  if (!isOpen) {
    return isAllSoldOut ? (
      <button type="button" onClick={() => setIsOpen(true)} className="btn btn-outline mt-2.5 w-full">
        Tell me when it is back
      </button>
    ) : (
      <button type="button" onClick={() => setIsOpen(true)} className="link-quiet mt-3 text-left underline">
        Is your choice sold out? We can tell you when it is back.
      </button>
    );
  }

  // Without stock per size, the choice made above is used until the shopper picks another here.
  const chosenLabel = (option: NormalizedProductOption) => choices[option.id] ?? option.choices.find((choice) => choice.id === selected[option.id])?.label ?? (option.choices.length === 1 ? option.choices[0]?.label : undefined) ?? "";
  const onlyVariant = soldOutVariants.length === 1 ? soldOutVariants[0]?.id ?? "" : "";

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSending(true);
    setError("");
    try {
      const response = await requestStorefrontApi("/api/stock-requests", {
        method: "POST",
        body: JSON.stringify({ product: product._id, name, phone, variantId: hasVariants ? variantId || onlyVariant : "", choices: hasVariants ? [] : options.map(chosenLabel).filter(Boolean) })
      });
      setAnswer(`${response.message}.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "We could not save this. Please try again.");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <form onSubmit={(event) => void submit(event)} aria-labelledby={`${id}-title`} className="mt-4 rounded-box border border-slate-200 bg-white p-4 sm:p-5">
      <h2 id={`${id}-title`} className="text-base font-semibold text-slate-950">Tell me when it is back</h2>
      <p className="mt-1 text-sm leading-6 text-slate-600">The store will send you a message on WhatsApp or call you. Nothing else.</p>
      <div ref={firstFieldRef} className="mt-4 space-y-4">
        {hasVariants ? (
          <Field label="Which one do you want?">
            <select required value={variantId || onlyVariant} onChange={(event) => setVariantId(event.target.value)} className={fieldClass}>
              <option value="">Choose one</option>
              {soldOutVariants.map((variant) => <option key={variant.id} value={variant.id}>{variant.optionValues.map((value) => value.valueLabel).join(", ") || variant.title}</option>)}
            </select>
          </Field>
        ) : (
          options.filter((option) => option.choices.length > 1).map((option) => (
            <Field key={option.id} label={optionLabel(option.name)}>
              <select required value={chosenLabel(option)} onChange={(event) => setChoices((current) => ({ ...current, [option.id]: event.target.value }))} className={fieldClass}>
                <option value="">Choose one</option>
                {option.choices.map((choice) => <option key={choice.id} value={choice.label}>{choice.label}</option>)}
              </select>
            </Field>
          ))
        )}
        <Field label="Phone or WhatsApp number">
          <input required type="tel" autoComplete="tel" maxLength={25} placeholder="0300 1234567" value={phone} onChange={(event) => setPhone(event.target.value)} className={fieldClass} />
        </Field>
        <Field label="Your name (optional)">
          <input autoComplete="name" maxLength={80} value={name} onChange={(event) => setName(event.target.value)} className={fieldClass} />
        </Field>
      </div>
      {error ? <p role="alert" className="mt-3 text-sm font-semibold text-red-700">{error}</p> : null}
      <button type="submit" disabled={isSending} className="btn btn-primary mt-4 w-full">
        {isSending ? "Saving…" : "Tell me"}
      </button>
    </form>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-slate-700">{label}</span>
      {children}
    </label>
  );
}
