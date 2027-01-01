"use client";

import { say } from "@shoppilot/shared";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDeferredValue, useState, type FormEvent } from "react";
import { useAdminToast } from "../components/AdminToast";
import { ask } from "../components/AskWindow";
import { ChosenProducts } from "../components/ChosenProducts";
import { FormSection, MoreSettings, SaveBar } from "../components/formParts";
import { PhotosField } from "../components/PhotosField";
import type { PickedProduct } from "../components/ProductPicker";
import { Area, Input, RowButton, Select, Toggle } from "../components/simpleForm";
import { SmallPhoto } from "../components/SmallPhoto";
import { apiFetch, getApiErrorMessage } from "../lib/api";
import { here } from "../lib/local";
import { storefrontUrl } from "../lib/storefront";
import { useData } from "../lib/useData";
import { useLeaveWarning } from "../lib/useLeaveWarning";
import { useMoney } from "../lib/useMoney";
import type { ProductListResponse } from "../products/types";
import { collectionPayload, emptyCollection, findProblem, formFromCollection, previewPath, sources, type CollectionForm as Form } from "./collectionData";
import type { Collection, CollectionDetailResponse } from "./types";

type Named = { _id: string; name: string };

/** Makes a collection, or changes one when it is given with its hand-picked products. */
export function CollectionForm({ collection, products = [] }: { collection?: Collection; products?: PickedProduct[] }) {
  const toast = useAdminToast();
  const router = useRouter();
  const { symbol } = useMoney();
  const categories = useData<{ items: Named[] }>("/api/categories?page=1&limit=100").data?.items ?? [];
  const [form, setForm] = useState<Form>(() => (collection ? formFromCollection(collection, products) : emptyCollection));
  const [isDirty, setIsDirty] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");
  useLeaveWarning(isDirty);

  const change = (patch: Partial<Form>) => {
    setForm((current) => ({ ...current, ...patch }));
    setIsDirty(true);
    setError("");
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const problem = findProblem(form);
    setError(problem);
    if (problem) return;
    setIsBusy(true);
    try {
      const { data } = await apiFetch<CollectionDetailResponse>(collection ? `/api/collections/${collection._id}` : "/api/collections", { method: collection ? "PATCH" : "POST", body: JSON.stringify(collectionPayload(form)) });
      setIsDirty(false);
      toast.success(collection ? "Saved." : `${form.name.trim()} is ready.`);
      if (!collection && data) router.replace(`/collections/${data.collection._id}`);
      else setForm((current) => ({ ...current, slug: data?.collection.slug ?? current.slug }));
    } catch (cause) {
      const message = getApiErrorMessage(cause, "This could not be saved. Please try again.");
      setError(/slug already exists/i.test(message) ? "Another collection has this name or web address. Please use a different one." : message);
    } finally {
      setIsBusy(false);
    }
  };

  const remove = async () => {
    if (!collection || !(await ask({ title: `Delete “${collection.name}”?`, text: "Its page is gone from your store, and you cannot undo this. The products in it stay.", yes: "Delete", danger: true }))) return;
    setIsBusy(true);
    try {
      await apiFetch(`/api/collections/${collection._id}`, { method: "DELETE" });
      setIsDirty(false);
      toast.success("The collection was deleted.");
      router.replace("/collections");
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "The collection could not be deleted. Please try again."));
      setIsBusy(false);
    }
  };

  const isByHand = form.sourceType === "manual";

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-5">
      <FormSection title="Name and photo">
        <Input label="Name" placeholder={`For example: ${here().feast} gifts`} value={form.name} onChange={(name) => change({ name })} />
        <Area label="One or two sentences (optional)" hint="They stand at the top of its page." value={form.description} onChange={(description) => change({ description })} />
        <PhotosField single look="wide" label="Photo (optional)" hint="Without one, your store shows a photo of its products." value={form.image ? [form.image] : []} onChange={([image = ""]) => change({ image })} />
      </FormSection>

      <FormSection title="What is in it?">
        <div role="radiogroup" aria-label="What is in it" className="grid gap-2 sm:grid-cols-2">
          {sources.map(({ id, name, text }) => (
            <label key={id} className={`flex min-h-16 cursor-pointer flex-col justify-center rounded-2xl border px-4 py-3 transition focus-within:ring-2 focus-within:ring-emerald-400 ${form.sourceType === id ? "border-emerald-500 bg-emerald-500/10" : "border-zinc-800 hover:border-zinc-600"}`}>
              <input type="radio" name="source" checked={form.sourceType === id} onChange={() => change({ sourceType: id })} className="sr-only" />
              <span className="font-semibold leading-6 text-strong">{name}</span>
              <span className="text-sm leading-6 text-zinc-400">{text}</span>
            </label>
          ))}
        </div>
        {isByHand ? <ChosenProducts isOrdered label="Choose products" value={form.picked} onChange={(picked) => change({ picked })} /> : null}
        {form.sourceType === "category" ? <Select label="Which category?" value={form.linkedCategory} onChange={(linkedCategory) => change({ linkedCategory })} options={[["", "Choose a category"], ...categories.map(({ _id, name }): [string, string] => [_id, name])]} /> : null}
        {form.sourceType === "tag" ? <Input label="Search word" hint="You write these on each product, under More settings. For more than one, put a comma between them." placeholder={here().feast.toLowerCase()} value={form.productTags} onChange={(productTags) => change({ productTags })} /> : null}
        {isByHand ? null : <InItNow path={previewPath(form)} />}
      </FormSection>

      {isByHand ? null : (
        <MoreSettings title="Only some of them" hint="Optional">
          <Input numeric label={`Price from (${symbol})`} value={form.minPrice} onChange={(minPrice) => change({ minPrice })} />
          <Input numeric label={`Price up to (${symbol})`} value={form.maxPrice} onChange={(maxPrice) => change({ maxPrice })} />
          <Input label="Sizes" hint="With commas: M, L, XL" value={form.filterSizes} onChange={(filterSizes) => change({ filterSizes })} />
          <Input label={say("Colours")} hint="With commas: Black, White" value={form.filterColors} onChange={(filterColors) => change({ filterColors })} />
          {form.sourceType !== "category" && categories.length ? (
            <fieldset className="md:col-span-2">
              <legend className="mb-2 text-sm font-semibold text-zinc-300">Only from these categories</legend>
              <div className="flex flex-wrap gap-2">
                {categories.map(({ _id, name }) => {
                  const isOn = form.filterCategories.includes(_id);
                  return <button key={_id} type="button" aria-pressed={isOn} onClick={() => change({ filterCategories: isOn ? form.filterCategories.filter((id) => id !== _id) : [...form.filterCategories, _id] })} className={`min-h-11 rounded-xl border px-4 text-sm font-semibold transition ${isOn ? "border-emerald-500 bg-emerald-500/10 text-emerald-200" : "border-zinc-700 text-zinc-300 hover:border-zinc-500"}`}>{name}</button>;
                })}
              </div>
            </fieldset>
          ) : null}
        </MoreSettings>
      )}

      <FormSection title="In your store">
        <Toggle label="Show this collection in the store" checked={form.isActive} onChange={(isActive) => change({ isActive })} />
        <Toggle label="Leave out what is sold out" checked={form.inStockOnly} onChange={(inStockOnly) => change({ inStockOnly })} />
        {collection ? (
          <p className="text-sm leading-6 text-zinc-400">
            Shoppers find it at <a href={storefrontUrl(`/collections/${collection.slug}`)} target="_blank" rel="noopener noreferrer" className="break-all font-semibold text-emerald-400 underline-offset-4 hover:underline">/collections/{collection.slug}</a>. Put it in <Link href="/navigation" className="font-semibold text-emerald-400 underline-offset-4 hover:underline">your menu</Link>, so they see it.
          </p>
        ) : null}
      </FormSection>

      <MoreSettings>
        <div className="md:col-span-2"><PhotosField single label="Photo for phones" hint="Without one, phones show the other photo." value={form.mobileImage ? [form.mobileImage] : []} onChange={([mobileImage = ""]) => change({ mobileImage })} /></div>
        <Input label="Web address" hint={collection ? "If you change this, links you shared before stop working." : "Leave this empty to use the name."} value={form.slug} onChange={(slug) => change({ slug })} />
        <Input label="Title on Google" hint="Leave this empty to use the name." value={form.metaTitle} onChange={(metaTitle) => change({ metaTitle })} />
        <div className="md:col-span-2"><Area label="Text on Google" value={form.metaDescription} onChange={(metaDescription) => change({ metaDescription })} /></div>
        <div className="md:col-span-2"><PhotosField single look="wide" label="Photo for shared links" hint="People see it when somebody sends them this page on WhatsApp or Facebook." value={form.ogImage ? [form.ogImage] : []} onChange={([ogImage = ""]) => change({ ogImage })} /></div>
      </MoreSettings>

      {collection ? <div className="flex justify-end"><RowButton danger disabled={isBusy} onClick={() => void remove()}>Delete this collection</RowButton></div> : null}
      <SaveBar label={collection ? "Save" : "Make this collection"} isSaving={isBusy} error={error} isDirty={Boolean(collection) && isDirty} />
    </form>
  );
}

/** Which products these rules find at this moment, so nobody has to guess. */
function InItNow({ path }: { path: string | null }) {
  const { data } = useData<ProductListResponse>(useDeferredValue(path));
  if (!path || !data) return null;
  const { total } = data.pagination;
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4" aria-live="polite">
      <p className={`text-sm font-semibold ${total ? "text-zinc-200" : "text-amber-300"}`}>{total === 1 ? "1 product is in it now" : total ? `${total} products are in it now` : "No product fits yet. Shoppers would see an empty page."}</p>
      {total ? <ul className="mt-3 flex gap-2 overflow-hidden">{data.items.map((product) => <li key={product._id}><SmallPhoto src={product.images[0]} className="h-20 w-16 rounded-xl" /><span className="sr-only">{product.name}</span></li>)}</ul> : null}
    </div>
  );
}
