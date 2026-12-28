"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useAdminToast } from "../components/AdminToast";
import { ask } from "../components/AskWindow";
import { FormSection, MoreSettings, SaveBar } from "../components/formParts";
import { PhotosField } from "../components/PhotosField";
import { Area, Input, RowButton, Toggle } from "../components/simpleForm";
import { TextEditor, TextPreview } from "../components/TextEditor";
import { apiFetch, getApiErrorMessage } from "../lib/api";
import { storefrontUrl } from "../lib/storefront";
import { refreshData } from "../lib/useData";
import { useLeaveWarning } from "../lib/useLeaveWarning";
import { findProblem, formFromPage, pagePayload, starters, unfinished, type PageForm } from "./pageData";
import type { CmsPage, PageDetailResponse } from "./types";

/** Writes a page with text, or changes one when it is given. */
export function PageEditor({ page }: { page?: CmsPage }) {
  const toast = useAdminToast();
  const router = useRouter();
  const [form, setForm] = useState(() => formFromPage(page));
  const [isDirty, setIsDirty] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");
  useLeaveWarning(isDirty);
  const gaps = unfinished(form.content);

  const change = (patch: Partial<PageForm>) => {
    setForm((current) => ({ ...current, ...patch }));
    setIsDirty(true);
    setError("");
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const problem = findProblem(form);
    setError(problem);
    if (problem) return;
    if (form.isShown && gaps.length && !(await ask({ title: "There are still brackets in the text", text: `Shoppers would read ${gaps[0]}. Do you want to show the page anyway?`, yes: "Show it anyway" }))) return;
    setIsBusy(true);
    try {
      const { data } = await apiFetch<PageDetailResponse>(page ? `/api/pages/${page._id}` : "/api/pages", { method: page ? "PATCH" : "POST", body: JSON.stringify(pagePayload(form)) });
      setIsDirty(false);
      void refreshData("/api/pages");
      toast.success(page ? "Saved." : `${form.title.trim()} is ready.`);
      if (!page && data) router.replace(`/pages/${data.page._id}`);
      else setForm((current) => ({ ...current, slug: data?.page.slug ?? current.slug }));
    } catch (cause) {
      const message = getApiErrorMessage(cause, "This could not be saved. Please try again.");
      setError(/slug already exists/i.test(message) ? "Another page has this title or web address. Please use a different one." : message);
    } finally {
      setIsBusy(false);
    }
  };

  const remove = async () => {
    if (!page || !(await ask({ title: `Delete “${page.title}”?`, text: "It is gone from your store, and you cannot undo this. Links to it stop working.", yes: "Delete", danger: true }))) return;
    setIsBusy(true);
    try {
      await apiFetch(`/api/pages/${page._id}`, { method: "DELETE" });
      setIsDirty(false);
      void refreshData("/api/pages?");
      toast.success("The page was deleted.");
      router.replace("/pages");
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "The page could not be deleted. Please try again."));
      setIsBusy(false);
    }
  };

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-5">
      {page || form.content ? null : (
        <FormSection title="Start with one of these" text="We wrote the first words. You fill in what is in brackets.">
          <div className="flex flex-wrap gap-2">
            {starters.map((starter) => <RowButton key={starter.title} onClick={() => change(starter)}>{starter.title}</RowButton>)}
          </div>
        </FormSection>
      )}

      <FormSection title="The page">
        <Input label="Title" placeholder="For example: About us" value={form.title} onChange={(title) => change({ title })} />
        <Input label="One line below the title (optional)" value={form.excerpt} onChange={(excerpt) => change({ excerpt })} />
        <TextEditor value={form.content} onChange={(content) => change({ content })} />
        {gaps.length ? <p className="text-sm leading-6 text-amber-300">Still to fill in: {gaps.slice(0, 4).join(" ")}{gaps.length > 4 ? " and more" : ""}</p> : null}
      </FormSection>

      {form.content.trim() ? <FormSection title="How it will look"><TextPreview title={form.title} excerpt={form.excerpt} photo={form.featuredImage} content={form.content} /></FormSection> : null}

      <FormSection title="In your store">
        <Toggle label="Show this page in the store" checked={form.isShown} onChange={(isShown) => change({ isShown })} />
        {page ? (
          <p className="text-sm leading-6 text-zinc-400">
            Shoppers find it at <a href={storefrontUrl(`/pages/${page.slug}`)} target="_blank" rel="noopener noreferrer" className="break-all font-semibold text-emerald-400 underline-offset-4 hover:underline">/pages/{page.slug}</a>. Put it in <Link href="/navigation" className="font-semibold text-emerald-400 underline-offset-4 hover:underline">your menus</Link>, so they do not have to search.
          </p>
        ) : null}
      </FormSection>

      <MoreSettings>
        <div className="md:col-span-2"><PhotosField single look="wide" label="Photo at the top" value={form.featuredImage ? [form.featuredImage] : []} onChange={([featuredImage = ""]) => change({ featuredImage })} /></div>
        <Input label="Web address" hint={page ? "If you change this, links you shared before stop working." : "Leave this empty to use the title."} value={form.slug} onChange={(slug) => change({ slug })} />
        <Input label="Title on Google" hint="Leave this empty to use the title." value={form.metaTitle} onChange={(metaTitle) => change({ metaTitle })} />
        <div className="md:col-span-2"><Area label="Text on Google" value={form.metaDescription} onChange={(metaDescription) => change({ metaDescription })} /></div>
        <div className="md:col-span-2"><PhotosField single look="wide" label="Photo for shared links" hint="People see it when somebody sends them this page on WhatsApp or Facebook." value={form.ogImage ? [form.ogImage] : []} onChange={([ogImage = ""]) => change({ ogImage })} /></div>
      </MoreSettings>

      {page ? <div className="flex justify-end"><RowButton danger disabled={isBusy} onClick={() => void remove()}>Delete this page</RowButton></div> : null}
      <SaveBar label={page ? "Save" : "Add this page"} isSaving={isBusy} error={error} isDirty={Boolean(page) && isDirty} />
    </form>
  );
}
