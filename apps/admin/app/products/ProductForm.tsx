"use client";

import Link from "next/link";
import { promisedPercent } from "@shoppilot/shared";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState, type FormEvent, type ReactNode } from "react";
import { useAdminToast } from "../components/AdminToast";
import { PhotosField } from "../components/PhotosField";
import { Area, Input, RowButton, Toggle } from "../components/simpleForm";
import { ApiClientError, apiFetch, getApiErrorMessage } from "../lib/api";
import { useLeaveWarning } from "../lib/useLeaveWarning";
import { useMoney } from "../lib/useMoney";
import { useStoreType } from "../lib/useStoreType";
import { DetailsSection, textOf } from "./DetailsSection";
import { ExtrasSection } from "./ExtrasSection";
import { OptionsSection, inputClass } from "./OptionsSection";
import { changesPayload, choicesTitle, emptyProductForm, findProblem, formFromProduct, newSlug, otherSlug, productPayload, slugify, splitList, usesRows, type Problem, type ProductForm as Form } from "./productData";
import type { Category, CategoryListResponse, Product, ProductDetailResponse } from "./types";

/** Adds a product, or changes one when `product` is given. */
export function ProductForm({ product, onSaved }: { product?: Product; onSaved?: (product: Product) => void }) {
  const toast = useAdminToast();
  const router = useRouter();
  const { symbol, formatMoney } = useMoney();
  const type = useStoreType();
  const [form, setForm] = useState<Form>(() => (product ? formFromProduct(product) : emptyProductForm()));
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [error, setError] = useState("");
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isWriting, setIsWriting] = useState(false);

  const change = (patch: Partial<Form>) => {
    setForm((current) => ({ ...current, ...patch }));
    setIsDirty(true);
    if (problem && (problem.field in patch || problem.field === "extras")) setProblem(null);
  };

  useEffect(() => {
    apiFetch<CategoryListResponse>("/api/categories?page=1&limit=100")
      .then((response) => setCategories(response.data?.items ?? []))
      .catch((cause) => {
        setCategories([]);
        setError(getApiErrorMessage(cause, "The categories could not be loaded. Please reload the page."));
      });
  }, []);

  useLeaveWarning(isDirty);

  const send = async () => {
    const payload = product ? changesPayload(form, product) : productPayload(form);
    const save = (slug: string) => apiFetch<ProductDetailResponse>(product ? `/api/products/${product._id}` : "/api/products", { method: product ? "PATCH" : "POST", body: JSON.stringify({ ...payload, slug }) });
    try {
      return await save(payload.slug ?? newSlug(form.name));
    } catch (cause) {
      // Two products may have the same name. Unless the owner wrote the address, another one is made.
      if (!form.slug.trim() && cause instanceof ApiClientError && /slug already exists/i.test(cause.message)) return save(otherSlug(form.name));
      throw cause;
    }
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const addAnother = (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "another";
    const found = findProblem(form);
    setProblem(found);
    setError("");
    if (found) {
      const place = document.getElementById(`product-${found.field}`);
      place?.scrollIntoView({ block: "center", behavior: "smooth" });
      place?.querySelector<HTMLElement>("input, select")?.focus({ preventScroll: true });
      return;
    }

    setIsSaving(true);
    try {
      const saved = (await send()).data?.product;
      setIsDirty(false);
      if (!saved) return;
      if (product) {
        toast.success("Saved.");
        setForm(formFromProduct(saved));
        onSaved?.(saved);
      } else if (addAnother) {
        toast.success(`${saved.name} was added.`);
        // The next product is often of the same kind.
        setForm({ ...emptyProductForm(), category: form.category });
        window.scrollTo({ top: 0 });
      } else {
        toast.success(`${saved.name} was added.`);
        router.push(`/products/${saved._id}`);
      }
    } catch (cause) {
      const message = getApiErrorMessage(cause, "The product could not be saved. Please try again.");
      setError(/slug already exists/i.test(message) ? "Another product has this web address. Please write a different one under More settings." : /sku already exists/i.test(message) ? "Another product has this product code (SKU). Please write a different one under More settings." : message);
    } finally {
      setIsSaving(false);
    }
  };

  const writeText = async () => {
    if (form.name.trim().length < 2) {
      setProblem({ field: "name", message: "Please write the name first." });
      document.querySelector<HTMLElement>("#product-name input")?.focus();
      return;
    }
    setIsWriting(true);
    try {
      const facts = form.attributes.map((attribute) => `${attribute.label}: ${textOf(attribute)}`).filter((fact) => fact.length <= 80 && !fact.endsWith(": "));
      const keyFeatures = [...facts, ...splitList(form.tags), ...form.options.flatMap((option) => option.choices.map((choice) => choice.label))].slice(0, 20);
      const response = await apiFetch<Pick<Form, "shortDescription" | "description" | "metaTitle" | "metaDescription">>("/api/products/ai/copy", { method: "POST", body: JSON.stringify({ productName: form.name, category: categories?.find((item) => item._id === form.category)?.name, keyFeatures, price: form.price ? Number(form.price) : undefined }) });
      if (response.data) {
        change(response.data);
        toast.success("The text is ready. Please read it before you save.");
      }
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "The text could not be written. Please try again."));
    } finally {
      setIsWriting(false);
    }
  };

  const price = Number(form.price);
  const salePrice = Number(form.discountPrice);
  const saving = form.discountPrice && salePrice > 0 && salePrice < price ? Math.round(((price - salePrice) / price) * 100) : 0;
  // Shoppers see this label on the photo, right next to the real discount.
  const labelPercent = promisedPercent(form.saleLabel);
  const isLabelTrue = labelPercent <= Math.max(saving, product?.sale?.percent ?? 0);
  const messageFor = (field: Problem["field"]) => (problem?.field === field ? problem.message : "");

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-5">
      <Section title="Photos">
        <Field name="images" problem={messageFor("images")}>
          <PhotosField label="Product photos" hint="The first photo is the one shoppers see in lists. You can choose many photos at once." value={form.images} onChange={(images) => change({ images })} />
        </Field>
      </Section>

      <Section title="Name and price">
        <Field name="name" problem={messageFor("name")}><Input label="Name" placeholder={`For example: ${type.productExample}`} value={form.name} onChange={(name) => change({ name })} /></Field>
        <Field name="category" problem={messageFor("category")}><CategoryField example={type.categoryExamples[0] ?? ""} categories={categories} value={form.category} onChange={(category) => change({ category })} onCreated={(category) => { setCategories((current) => [...(current ?? []), category]); change({ category: category._id }); }} /></Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field name="price" problem={messageFor("price")}><Input numeric label={`Price (${symbol})`} value={form.price} onChange={(value) => change({ price: value })} /></Field>
          <Field name="discountPrice" problem={messageFor("discountPrice")}><Input numeric label={product?.sale ? `Its own sale price (${symbol}, optional)` : `Sale price (${symbol}, optional)`} hint={product?.sale ? (form.discountPrice ? "It has this price again when the sale is over." : "Empty: after the sale it has its normal price again.") : saving ? `Shoppers pay ${formatMoney(salePrice)} and save ${saving}%.` : "Leave this empty when there is no sale."} value={form.discountPrice} onChange={(value) => change({ discountPrice: value })} /></Field>
        </div>
      </Section>

      {product?.sale ? (
        <p className="rounded-2xl border border-sky-900/60 bg-sky-950/40 px-4 py-3 text-sm leading-6 text-sky-200">
          This product is in your sale <b>{product.sale.name}</b> ({product.sale.percent}% off), so shoppers pay {formatMoney(product.discountPrice ?? product.price)} now.{" "}
          <Link href="/sales" className="font-semibold underline underline-offset-4">See your sales</Link>
        </p>
      ) : null}

      <Section title={choicesTitle(type)} text="Tap what you sell. Leave this empty if there is only one kind.">
        <Field name="options" problem={messageFor("options")}><OptionsSection type={type} form={form} onChange={change} /></Field>
        {usesRows(form) ? null : <Field name="stock" problem={messageFor("stock")}><Input numeric label="How many do you have?" placeholder="0" value={form.stock} onChange={(stock) => change({ stock })} /></Field>}
      </Section>

      <Section title="Description">
        <div><RowButton disabled={isWriting} onClick={() => void writeText()}>{isWriting ? "Writing…" : "Write it for me (AI)"}</RowButton></div>
        <Area label="In short" hint="One or two sentences, shown next to the price." value={form.shortDescription} onChange={(shortDescription) => change({ shortDescription })} />
        <Area label="Everything about it" value={form.description} onChange={(description) => change({ description })} />
      </Section>

      <Section title="What shoppers ask" text="Your answers stand on the product page, and shoppers can filter by most of them. Skip what does not fit: it stays hidden.">
        <DetailsSection facts={type.facts} attributes={form.attributes} onChange={(attributes) => change({ attributes })} />
      </Section>

      <Section title="More for its page" text="Only if it helps to sell this product. Most products do not need these.">
        <Field name="extras" problem={messageFor("extras")}><ExtrasSection type={type} form={form} onChange={change} /></Field>
      </Section>

      <details className="group rounded-3xl border border-zinc-800 bg-zinc-950">
        <summary className="flex min-h-14 cursor-pointer items-center px-4 text-lg font-semibold text-white sm:px-6">More settings<span className="ml-3 text-sm font-normal text-zinc-400">You can leave these alone</span></summary>
        <div className="grid gap-5 px-4 pb-6 sm:px-6 md:grid-cols-2">
          <Input label="Label on the photo" hint={isLabelTrue ? undefined : `This says ${labelPercent}%, but this product is ${saving ? `only ${saving}% cheaper` : "not reduced"}. The real discount shows on the photo by itself, so you can leave this empty.`} placeholder="For example: New" value={form.saleLabel} onChange={(saleLabel) => change({ saleLabel })} />
          <Input label="Search words" hint="Words shoppers may search for, with commas between them." placeholder="eid, wedding, summer" value={form.tags} onChange={(tags) => change({ tags })} />
          <Input label="Product code (SKU)" hint={product ? undefined : "Leave this empty and a code is made for you."} value={form.sku} onChange={(sku) => change({ sku })} />
          <Input label="Web address" hint={product ? "If you change this, links you shared before stop working." : `Leave this empty for: /products/${form.name.trim() ? newSlug(form.name) : "name-of-the-product"}`} value={form.slug} onChange={(slug) => change({ slug: slug.endsWith("-") ? `${slugify(slug)}-` : slugify(slug) })} />
          <Input label="Title on Google" hint="Leave this empty to use the name." value={form.metaTitle} onChange={(metaTitle) => change({ metaTitle })} />
          <Input label="Text on Google" hint="Leave this empty to use the short description." value={form.metaDescription} onChange={(metaDescription) => change({ metaDescription })} />
        </div>
      </details>

      <Section title="In your store">
        <Toggle label="Show this product in the store" checked={form.isActive} onChange={(isActive) => change({ isActive })} />
        <Toggle label="Show it with the featured products" checked={form.isFeatured} onChange={(isFeatured) => change({ isFeatured })} />
      </Section>

      {/* Fixed, not sticky: the page frame hides its overflow. The left edge leaves room for the menu. */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-zinc-800 bg-zinc-950/95 py-3 backdrop-blur lg:left-[304px]">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          {error || problem ? <p role="alert" className="mb-3 text-sm font-semibold text-red-300">{error || problem?.message}</p> : null}
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" disabled={isSaving} className="min-h-12 flex-1 rounded-xl bg-emerald-500 px-6 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400 sm:flex-none">{isSaving ? "Saving…" : product ? "Save changes" : "Add product"}</button>
            {product ? null : <button type="submit" value="another" disabled={isSaving} className="min-h-12 flex-1 rounded-xl border border-zinc-700 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-900 disabled:opacity-50 sm:flex-none">Add and start another</button>}
            {product && isDirty ? <span className="text-sm text-amber-300">Not saved yet</span> : null}
          </div>
        </div>
      </div>
    </form>
  );
}

function Section({ title, text, children }: { title: string; text?: string; children: ReactNode }) {
  return (
    <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-4 sm:p-6">
      <h2 className="font-admin-heading text-lg font-semibold text-white">{title}</h2>
      {text ? <p className="mt-1 text-sm leading-6 text-zinc-400">{text}</p> : null}
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  );
}

function Field({ name, problem, children }: { name: Problem["field"]; problem: string; children: ReactNode }) {
  return (
    <div id={`product-${name}`} className={problem ? "rounded-xl outline outline-2 outline-offset-8 outline-red-500/60" : ""}>
      {children}
      {problem ? <p className="mt-2 text-sm font-semibold text-red-300">{problem}</p> : null}
    </div>
  );
}

/** Choose a category, or make one without leaving the page. */
function CategoryField({ example, categories, value, onChange, onCreated }: { example: string; categories: Category[] | null; value: string; onChange: (id: string) => void; onCreated: (category: Category) => void }) {
  const id = useId();
  const [name, setName] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [error, setError] = useState("");
  // A new store has none yet, and a product cannot be saved without one.
  const isNew = name !== null || categories?.length === 0;

  const add = async () => {
    const wanted = (name ?? "").trim();
    if (wanted.length < 2) {
      setError("Please write the name of the category.");
      return;
    }
    setIsAdding(true);
    setError("");
    try {
      const category = (await apiFetch<{ category: Category }>("/api/categories", { method: "POST", body: JSON.stringify({ name: wanted, slug: slugify(wanted) || `category-${Date.now().toString(36)}` }) })).data?.category;
      if (category) onCreated(category);
      setName(null);
    } catch (cause) {
      setError(getApiErrorMessage(cause, "The category could not be added. Please try again."));
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold text-zinc-300">{isNew ? "New category" : "Category"}</label>
      {isNew ? (
        <div className="flex flex-wrap gap-2">
          <input
            id={id}
            maxLength={120}
            placeholder={`For example: ${example}`}
            value={name ?? ""}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              void add();
            }}
            className={`${inputClass} flex-1 basis-48`}
          />
          <RowButton disabled={isAdding} onClick={() => void add()}>{isAdding ? "Adding…" : "Add category"}</RowButton>
          {categories?.length ? <RowButton onClick={() => { setName(null); setError(""); }}>Cancel</RowButton> : null}
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <select id={id} value={value} onChange={(event) => onChange(event.target.value)} className={`${inputClass} flex-1 basis-48`}>
            <option value="">{categories ? "Choose a category" : "Loading…"}</option>
            {categories?.map((category) => <option key={category._id} value={category._id}>{category.name}</option>)}
          </select>
          <RowButton onClick={() => setName("")}>New category</RowButton>
        </div>
      )}
      {error ? <p role="alert" className="mt-2 text-sm text-red-300">{error}</p> : null}
    </div>
  );
}
