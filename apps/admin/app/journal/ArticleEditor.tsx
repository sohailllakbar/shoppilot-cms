"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useAdminToast } from "../components/AdminToast";
import { ask } from "../components/AskWindow";
import { ChosenProducts } from "../components/ChosenProducts";
import { FormSection, MoreSettings, SaveBar } from "../components/formParts";
import { PhotosField } from "../components/PhotosField";
import { Area, DateInput, Input, RowButton, Toggle } from "../components/simpleForm";
import { TextEditor, TextPreview } from "../components/TextEditor";
import { apiFetch, getApiErrorMessage } from "../lib/api";
import { isEasternHere } from "../lib/local";
import { storefrontUrl } from "../lib/storefront";
import { refreshData, useData } from "../lib/useData";
import { useLeaveWarning } from "../lib/useLeaveWarning";
import { unfinished } from "../pages/pageData";
import { articlePayload, articleState, findProblem, formFromArticle, mostProducts, starters, type ArticleForm } from "./articleData";
import type { Article, ArticleDetailResponse, ArticleListResponse } from "./types";

const linkClass = "font-semibold text-emerald-400 underline-offset-4 hover:underline";

/** Writes an article, or changes one when it is given. */
export function ArticleEditor({ article, timeZone }: { article?: Article; timeZone?: string }) {
  const toast = useAdminToast();
  const router = useRouter();
  const topics = useData<ArticleListResponse>("/api/articles?page=1&limit=1").data?.topics ?? [];
  const [saved, setSaved] = useState(article);
  const [form, setForm] = useState(() => formFromArticle(article, timeZone));
  const [isDirty, setIsDirty] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");
  useLeaveWarning(isDirty);
  const gaps = unfinished([form.title, form.excerpt, form.content].join("\n"));
  const state = saved ? articleState(saved, timeZone) : null;

  const change = (patch: Partial<ArticleForm>) => {
    setForm((current) => ({ ...current, ...patch }));
    setIsDirty(true);
    setError("");
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const problem = findProblem(form);
    setError(problem);
    if (problem) return;
    if (form.isShown && gaps.length && !(await ask({ title: "There are still brackets in the text", text: `Shoppers would read ${gaps[0]}. Do you want to show the article anyway?`, yes: "Show it anyway" }))) return;
    setIsBusy(true);
    try {
      const { data } = await apiFetch<ArticleDetailResponse>(saved ? `/api/articles/${saved._id}` : "/api/articles", { method: saved ? "PATCH" : "POST", body: JSON.stringify(articlePayload(form, formFromArticle(saved, timeZone).day)) });
      setIsDirty(false);
      void refreshData("/api/articles");
      const now = data && articleState(data.article, timeZone);
      toast.success(now?.isWaiting ? `Saved. ${now.text}.` : saved ? "Saved." : `${form.title.trim()} is ready.`);
      if (!data) return;
      if (!article) router.replace(`/journal/${data.article._id}`);
      setSaved(data.article);
      setForm(formFromArticle(data.article, timeZone));
    } catch (cause) {
      const message = getApiErrorMessage(cause, "This could not be saved. Please try again.");
      setError(/slug already exists/i.test(message) ? "Another article has this title or web address. Please use a different one." : message);
    } finally {
      setIsBusy(false);
    }
  };

  const remove = async () => {
    if (!saved || !(await ask({ title: `Delete “${saved.title}”?`, text: "It is gone from your store, and you cannot undo this. Links to it stop working.", yes: "Delete", danger: true }))) return;
    setIsBusy(true);
    try {
      await apiFetch(`/api/articles/${saved._id}`, { method: "DELETE" });
      setIsDirty(false);
      void refreshData("/api/articles?");
      toast.success("The article was deleted.");
      router.replace("/journal");
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "The article could not be deleted. Please try again."));
      setIsBusy(false);
    }
  };

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-5">
      {saved || form.content ? null : (
        <FormSection title="Start with one of these" text="People ask Google such things before they buy. You fill in what is in brackets.">
          <div className="flex flex-wrap gap-2">
            {starters.map(({ name, ...starter }) => <RowButton key={name} onClick={() => change(starter)}>{name}</RowButton>)}
          </div>
        </FormSection>
      )}

      <FormSection title="The article">
        <Input label="Title" placeholder={`For example: How to wash ${isEasternHere() ? "lawn" : "linen"} so it stays soft`} value={form.title} onChange={(title) => change({ title })} />
        <Input label="One line below the title (optional)" hint="It also stands on the card of the article, and on Google." value={form.excerpt} onChange={(excerpt) => change({ excerpt })} />
        <PhotosField single look="wide" label="Main photo" value={form.photo ? [form.photo] : []} onChange={([photo = ""]) => change({ photo })} />
        <TextEditor value={form.content} onChange={(content) => change({ content })} />
        {gaps.length ? <p className="text-sm leading-6 text-amber-300">Still to fill in: {gaps.slice(0, 4).join(" ")}{gaps.length > 4 ? " and more" : ""}</p> : null}
      </FormSection>

      <FormSection title="Products in this article" text="Shoppers see them below the text, and each of these products leads to the article too.">
        <ChosenProducts isOrdered label="Choose products" max={mostProducts} value={form.products} onChange={(products) => change({ products })} />
      </FormSection>

      <FormSection title="Topic and writer" text="You can leave both empty.">
        <div className="grid gap-5 sm:grid-cols-2">
          <Input label="Topic" hint="Articles with the same topic stand together." placeholder="For example: Care" value={form.topic} list={topics} onChange={(topic) => change({ topic })} />
          <Input label="Who wrote it" placeholder="For example: Sana" value={form.author} onChange={(author) => change({ author })} />
        </div>
      </FormSection>

      {form.content.trim() ? <FormSection title="How it will look"><TextPreview title={form.title} excerpt={form.excerpt} photo={form.photo} content={form.content} /></FormSection> : null}

      <FormSection title="In your store">
        <Toggle label="Show this article in the store" checked={form.isShown} onChange={(isShown) => change({ isShown })} />
        {form.isShown ? (
          <div className="max-w-xs">
            <DateInput label="The day it comes out" value={form.day} onChange={(day) => change({ day })} />
            <p className="mt-1.5 text-sm leading-6 text-zinc-400">{form.day ? "Choose a later day, and it waits until then." : "Without a day it comes out when you save."}</p>
          </div>
        ) : null}
        {saved && state ? (
          <p className="text-sm leading-6 text-zinc-400">
            {state.isWaiting ? `${state.text}. Until then nobody sees it.` : saved.status === "published" ? <>Shoppers find it at <a href={storefrontUrl(`/journal/${saved.slug}`)} target="_blank" rel="noopener noreferrer" className={`break-all ${linkClass}`}>/journal/{saved.slug}</a>. Put your journal in <Link href="/navigation" className={linkClass}>your menus</Link>, or on <Link href="/website-builder" className={linkClass}>your home page</Link>.</> : "It is hidden: only you can see it."}
          </p>
        ) : null}
      </FormSection>

      <MoreSettings>
        <Input label="Web address" hint={saved ? "If you change this, links you shared before stop working." : "Leave this empty to use the title."} value={form.slug} onChange={(slug) => change({ slug })} />
        <Input label="Title on Google" hint="Leave this empty to use the title." value={form.metaTitle} onChange={(metaTitle) => change({ metaTitle })} />
        <div className="md:col-span-2"><Area label="Text on Google" hint="Leave this empty to use the line below the title." value={form.metaDescription} onChange={(metaDescription) => change({ metaDescription })} /></div>
        <div className="md:col-span-2"><PhotosField single look="wide" label="Photo for shared links" hint="People see it when somebody sends them this article on WhatsApp or Facebook. Without one, it is the main photo." value={form.ogImage ? [form.ogImage] : []} onChange={([ogImage = ""]) => change({ ogImage })} /></div>
      </MoreSettings>

      {saved ? <div className="flex justify-end"><RowButton danger disabled={isBusy} onClick={() => void remove()}>Delete this article</RowButton></div> : null}
      <SaveBar label={saved ? "Save" : "Add this article"} isSaving={isBusy} error={error} isDirty={Boolean(saved) && isDirty} />
    </form>
  );
}
