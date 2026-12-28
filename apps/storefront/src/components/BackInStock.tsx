import { t, tMessage } from "@shoppilot/shared";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { hasVariantMatrix, optionLabel, type NormalizedProductOption } from "../lib/productOptions";
import { requestStorefrontApi, type Product } from "../lib/storefront";
import { Notice, SelectField, TextField } from "./TextField";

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
        {t("Tell me when it is back")}
      </button>
    ) : (
      <button type="button" onClick={() => setIsOpen(true)} className="link-quiet mt-3 text-start underline">
        {t("Is your choice sold out? We can tell you when it is back.")}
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
      setAnswer(`${tMessage(response.message)}.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("We could not save this. Please try again."));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <form onSubmit={(event) => void submit(event)} aria-labelledby={`${id}-title`} className="mt-4 rounded-box border border-slate-200 bg-white p-4 sm:p-5">
      <h2 id={`${id}-title`} className="heading text-lg">{t("Tell me when it is back")}</h2>
      <p className="mt-1 text-sm leading-6 text-slate-600">{t("The store will send you a message on WhatsApp or call you. Nothing else.")}</p>
      <div ref={firstFieldRef} className="mt-4 space-y-3">
        {hasVariants ? (
          <SelectField label={t("Which one do you want?")} value={variantId || onlyVariant} onChange={setVariantId} options={soldOutVariants.map((variant) => [variant.id, variant.optionValues.map((value) => value.valueLabel).join(", ") || variant.title] as const)} placeholder={t("Choose one")} required />
        ) : (
          options.filter((option) => option.choices.length > 1).map((option) => (
            <SelectField key={option.id} label={optionLabel(option.name)} value={chosenLabel(option)} onChange={(value) => setChoices((current) => ({ ...current, [option.id]: value }))} options={option.choices.map((choice) => [choice.label, choice.label] as const)} placeholder={t("Choose one")} required />
          ))
        )}
        <TextField label={t("Phone or WhatsApp number")} type="tel" autoComplete="tel" maxLength={25} value={phone} onChange={setPhone} missing={t("Please enter your number, so the store can reach you.")} required />
        <TextField label={t("Your name (optional)")} autoComplete="name" maxLength={80} value={name} onChange={setName} />
        {error ? <Notice tone="bad">{error}</Notice> : null}
      </div>
      <button type="submit" disabled={isSending} className="btn btn-primary mt-4 w-full">
        {isSending ? t("Saving…") : t("Tell me")}
      </button>
    </form>
  );
}
