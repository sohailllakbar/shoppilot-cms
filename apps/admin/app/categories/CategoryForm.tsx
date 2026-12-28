"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useAdminToast } from "../components/AdminToast";
import { ask } from "../components/AskWindow";
import { FormSection, MoreSettings, SaveBar } from "../components/formParts";
import { PhotosField } from "../components/PhotosField";
import { Area, Input, RowButton, Toggle } from "../components/simpleForm";
import { newAddress } from "../collections/collectionData";
import { apiFetch, getApiErrorMessage } from "../lib/api";
import { storefrontUrl } from "../lib/storefront";
import { refreshData } from "../lib/useData";
import { useLeaveWarning } from "../lib/useLeaveWarning";
import { useStoreType } from "../lib/useStoreType";
import type { Category, CategoryDetailResponse } from "./types";

/** Makes a category, or changes one when it is given. */
export function CategoryForm({ category }: { category?: Category }) {
  const toast = useAdminToast();
  const router = useRouter();
  const type = useStoreType();
  const [form, setForm] = useState({ name: category?.name ?? "", description: category?.description ?? "", image: category?.image ?? "", slug: category?.slug ?? "", isActive: category?.isActive ?? true });
  const [isDirty, setIsDirty] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");
  useLeaveWarning(isDirty);

  const change = (patch: Partial<typeof form>) => {
    setForm((current) => ({ ...current, ...patch }));
    setIsDirty(true);
    setError("");
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const name = form.name.trim();
    if (name.length < 2) return setError("Give the category a name.");
    const slug = newAddress(form.slug || name, "category");
    if (slug.length < 2) return setError("Write the web address with English letters or numbers, under More settings.");
    setIsBusy(true);
    try {
      const { data } = await apiFetch<CategoryDetailResponse>(category ? `/api/categories/${category._id}` : "/api/categories", { method: category ? "PATCH" : "POST", body: JSON.stringify({ ...form, name, description: form.description.trim(), slug }) });
      setIsDirty(false);
      void refreshData("/api/categories");
      toast.success(category ? "Saved." : `${name} is ready.`);
      if (category) setForm((current) => ({ ...current, slug }));
      else if (data) router.replace("/categories");
    } catch (cause) {
      const message = getApiErrorMessage(cause, "This could not be saved. Please try again.");
      setError(/slug already exists/i.test(message) ? "Another category has this name or web address. Please use a different one." : message);
    } finally {
      setIsBusy(false);
    }
  };

  const remove = async () => {
    if (!category || !(await ask({ title: `Delete “${category.name}”?`, text: "You cannot undo this. A category that still has products cannot be deleted: move them to another category first.", yes: "Delete", danger: true }))) return;
    setIsBusy(true);
    try {
      await apiFetch(`/api/categories/${category._id}`, { method: "DELETE" });
      setIsDirty(false);
      void refreshData("/api/categories?");
      toast.success("The category was deleted.");
      router.replace("/categories");
    } catch (cause) {
      const message = getApiErrorMessage(cause, "The category could not be deleted. Please try again.");
      toast.error(/products before deleting/i.test(message) ? "It still has products. Move them to another category first." : message);
      setIsBusy(false);
    }
  };

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-5">
      <FormSection title="Name and photo">
        <Input label="Name" placeholder={type.categoryExamples[0]} value={form.name} onChange={(name) => change({ name })} />
        <PhotosField single label="Photo (optional)" hint="Without one, your store shows a photo of its products." value={form.image ? [form.image] : []} onChange={([image = ""]) => change({ image })} />
        <Area label="One or two sentences (optional)" hint="They stand at the top of its page." value={form.description} onChange={(description) => change({ description })} />
      </FormSection>

      <FormSection title="In your store">
        <Toggle label="Show this category in the store" checked={form.isActive} onChange={(isActive) => change({ isActive })} />
        {category ? <p className="text-sm leading-6 text-zinc-400">Shoppers find it at <a href={storefrontUrl(`/categories/${category.slug}`)} target="_blank" rel="noopener noreferrer" className="break-all font-semibold text-emerald-400 underline-offset-4 hover:underline">/categories/{category.slug}</a>.</p> : null}
        {category ? <p className="text-sm leading-6 text-zinc-400"><Link href={`/products?category=${category._id}`} className="font-semibold text-emerald-400 underline-offset-4 hover:underline">See its products</Link></p> : null}
      </FormSection>

      {category && (type.hasSizeChart || category.sizeChart) ? (
        <FormSection title="Size chart" text="Shoppers can open it next to the sizes on every product in this category.">
          <Link href={`/categories/${category._id}/size-chart`} className="inline-flex min-h-11 items-center rounded-xl border border-zinc-700 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-900">{category.sizeChart ? "Change the size chart" : "Add a size chart"}</Link>
        </FormSection>
      ) : null}

      <MoreSettings>
        <Input label="Web address" hint={category ? "If you change this, links you shared before stop working." : "Leave this empty to use the name."} value={form.slug} onChange={(slug) => change({ slug })} />
      </MoreSettings>

      {category ? <div className="flex justify-end"><RowButton danger disabled={isBusy} onClick={() => void remove()}>Delete this category</RowButton></div> : null}
      <SaveBar label={category ? "Save" : "Add this category"} isSaving={isBusy} error={error} isDirty={Boolean(category) && isDirty} />
    </form>
  );
}
