"use client";

import { ArrowLeft, ExternalLink } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { AdminLayout } from "../../../../components/AdminLayout";
import { useAdminToast } from "../../../../components/AdminToast";
import { AuthGuard } from "../../../../components/AuthGuard";
import type { PickedProduct } from "../../../../components/ProductPicker";
import { Area, Input, Toggle } from "../../../../components/simpleForm";
import { Panel } from "../../../../dashboard/Panel";
import { apiFetch, getApiErrorMessage } from "../../../../lib/api";
import { storefrontUrl } from "../../../../lib/storefront";
import { keepPlace, rememberSection, sectionToOpen } from "../../../homeSection";
import { DevicePreviewFrame } from "../../../hero-kit/DevicePreviewFrame";
import { SaveBar, useSectionForm } from "../../../SaveBar";
import { sectionKinds } from "../../../sections";
import { StandardSectionNote } from "../../../StandardSectionNote";
import type { PageSection, PageSectionDetailResponse, PageSectionListResponse } from "../../../types";

type Words = { title: string; subtitle: string; description: string; isActive: boolean };
type ShopBlockType = "product_grid" | "category_grid" | "collection_grid" | "banner" | "reviews" | "newsletter" | "shop_look" | "product_tabs" | "shop_videos" | "promise_line" | "need_links" | "before_after" | "story" | "content" | "faqs";
export type Device = "mobile" | "tablet" | "desktop";
export type Change<Form> = (change: Partial<Form> | ((form: Form) => Partial<Form>)) => void;

/** The list from the API brings the products along, not only their ids. */
export const productsIn = (section: PageSection) => (section.linkedProducts as unknown[]).filter((product): product is PickedProduct => Boolean(product) && typeof product === "object");

type WordsShown = "all" | "short" | "none";

type ShopBlockPageProps<Own extends object> = {
  type: ShopBlockType;
  /** What the store shows as the title when the owner writes none. */
  standardTitle: string | ((form: Own & Words) => string);
  /** Where a new one goes on the page. */
  place: number;
  empty: Own;
  read: (section: PageSection) => Own & Partial<Words>;
  /** Settings that are not named here stay as they were saved. */
  write: (form: Own & Words) => Partial<Pick<PageSection, "title" | "subtitle" | "description" | "image" | "buttonText" | "buttonLink" | "dataSource" | "linkedCategory" | "linkedProducts" | "linkedBanner" | "layout" | "settings">>;
  /** What still has to be done before it can be saved. */
  problemOf: (form: Own & Words) => string;
  isUploading?: boolean;
  /** "none" for a block that shows no title. "short" leaves out the text under the title, when the block asks for it itself. */
  words?: WordsShown | ((form: Own & Words) => WordsShown);
  /** The block as the store draws it, with what the form says now. */
  preview?: (form: Own & Words, device: Device) => ReactNode;
  /** What the store shows by itself until the owner saves one. */
  automatic?: "categories" | "products" | "reviews" | "newsletter";
  children: (form: Own & Words, change: Change<Own>) => ReactNode;
};

/** One simple page to edit one shopping block of the home page: its own part first, then the words. */
export function ShopBlockPage<Own extends object>({ type, standardTitle, place, empty, read, write, problemOf, isUploading = false, words = "all", preview, automatic, children }: ShopBlockPageProps<Own>) {
  const toast = useAdminToast();
  const kind = sectionKinds[type];
  const [section, setSection] = useState<PageSection | null>(null);
  const [isFirst, setIsFirst] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const { form, setForm, isDirty, isLoaded, open, markSaved, discard } = useSectionForm<Own & Words>({ title: "", subtitle: "", description: "", isActive: true, ...empty });

  const shownWords = typeof words === "function" ? words(form) : words;

  const change: Change<Own & Words> = (next) => {
    setError("");
    setForm((current) => ({ ...current, ...(typeof next === "function" ? next(current) : next) }));
  };

  const load = async () => {
    setError("");
    try {
      const query = new URLSearchParams({ page: "1", limit: "50", pageKey: "home", type, sortBy: "sortOrder", sortOrder: "asc" });
      const response = await apiFetch<PageSectionListResponse>(`/api/page-sections?${query.toString()}`);
      const wanted = sectionToOpen(response.data?.sections);
      // The database leaves out settings that are empty.
      const found = wanted ? { ...wanted, settings: wanted.settings ?? {} } : null;
      setIsFirst(!response.data?.sections.length);
      setSection(found);
      open(found ? { title: found.title, subtitle: found.subtitle, description: found.description, isActive: found.isActive, ...read(found) } : { title: "", subtitle: "", description: "", isActive: true, ...empty });
    } catch (cause) {
      setError(getApiErrorMessage(cause, "This could not load. Please try again."));
    }
  };

  useEffect(() => {
    void load();
    // Once, when the page opens.
  }, []);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const problem = problemOf(form);
    setError(problem);
    if (problem) return;
    setIsSaving(true);
    try {
      const { title, subtitle, description, isActive } = form;
      const body = { pageKey: "home", type, dataSource: "manual", layout: "grid", title: title.trim(), subtitle: subtitle.trim(), description: description.trim(), isActive, sortOrder: place, ...write(form) };
      body.settings = { ...section?.settings, ...body.settings };
      const response = await apiFetch<PageSectionDetailResponse>(section ? `/api/page-sections/${section._id}` : "/api/page-sections", { method: section ? "PATCH" : "POST", body: JSON.stringify(keepPlace(body, !section)) });
      setSection(response.data?.section ?? section);
      setIsFirst(false);
      rememberSection(response.data?.section._id);
      markSaved(form);
      toast.success(isActive ? "Saved. Your customers see it now." : "Saved. It is hidden from your customers.");
    } catch (cause) {
      setError(getApiErrorMessage(cause, "This could not be saved. Please try again."));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AuthGuard>
      <AdminLayout>
        <form onSubmit={(event) => void save(event)} className={`mx-auto w-full ${preview ? "max-w-[1440px]" : "max-w-[900px]"} space-y-6 px-4 py-6 sm:px-6 sm:py-8`}>
          <header>
            <div className="flex flex-wrap items-center justify-between gap-x-4">
              <Link href="/website-builder" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-zinc-400 hover:text-white"><ArrowLeft className="h-4 w-4" /> Home page</Link>
              <a href={storefrontUrl()} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-emerald-400 underline-offset-4 hover:underline">See your store <ExternalLink className="h-4 w-4" /></a>
            </div>
            <h1 className="font-admin-heading mt-1 text-3xl font-semibold tracking-tight text-white sm:text-4xl">{kind.name}</h1>
            <p className="mt-2 max-w-2xl text-base leading-7 text-zinc-400">{kind.about}</p>
          </header>

          {isLoaded ? (
            <div className={preview ? "grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]" : ""}>
              <div className="min-w-0 space-y-6">
                {automatic && isFirst ? <StandardSectionNote section={automatic} /> : null}
                {children(form, change as Change<Own>)}
                <Panel title={shownWords === "none" ? "In your store" : "Words"}>
                  <div className="space-y-5 p-4 sm:p-5">
                    {shownWords === "none" ? null : (
                      <>
                        <Input label="Title" value={form.title} placeholder={typeof standardTitle === "function" ? standardTitle(form) : standardTitle} onChange={(title) => change({ title } as Partial<Own & Words>)} />
                        <Input label="Small line above the title" hint="You can leave this empty." value={form.subtitle} onChange={(subtitle) => change({ subtitle } as Partial<Own & Words>)} />
                        {shownWords === "short" ? null : <Area label="Text under the title" hint="You can leave this empty." value={form.description} onChange={(description) => change({ description } as Partial<Own & Words>)} />}
                      </>
                    )}
                    <Toggle label="Show it in your store" checked={form.isActive} onChange={(isActive) => change({ isActive } as Partial<Own & Words>)} />
                  </div>
                </Panel>
              </div>
              {preview ? <Preview>{(device) => preview(form, device)}</Preview> : null}
            </div>
          ) : null}

          <SaveBar
            words={form}
            step={0}
            steps={1}
            onStep={() => undefined}
            isLoaded={isLoaded}
            isDirty={isDirty}
            isNew={!section}
            isSaving={isSaving}
            waitingFor={isUploading ? "Photo uploading…" : undefined}
            error={error}
            onDiscard={() => {
              void discard();
              setError("");
            }}
            onRetry={() => void load()}
          />
        </form>
      </AdminLayout>
    </AuthGuard>
  );
}

/** Stands in the preview until there is something to draw. */
export const PreviewHint = ({ children }: { children: ReactNode }) => <p style={{ color: "#52525b" }} className="px-6 py-12 text-center text-base leading-7">{children}</p>;

const devices: Array<[Device, string]> = [["mobile", "Phone"], ["tablet", "Tablet"], ["desktop", "Computer"]];

/** The very parts the store draws, in a box as wide as a real phone, tablet or computer. */
function Preview({ children }: { children: (device: Device) => ReactNode }) {
  const [device, setDevice] = useState<Device>("mobile");
  return (
    <Panel
      title="How it looks"
      className="xl:sticky xl:top-6"
      action={
        <div role="group" aria-label="Show it on" className="flex rounded-xl border border-zinc-700 p-1">
          {devices.map(([value, label]) => (
            <button key={value} type="button" aria-pressed={device === value} onClick={() => setDevice(value)} className={`min-h-10 rounded-lg px-3 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${device === value ? "bg-emerald-500 text-zinc-950" : "text-zinc-300 hover:text-white"}`}>{label}</button>
          ))}
        </div>
      }
    >
      <div className="max-h-[75vh] overflow-y-auto p-4 sm:p-5">
        <DevicePreviewFrame device={device} chrome={false}>{() => <div style={{ background: "rgb(var(--page))", color: "rgb(var(--grey-900))" }}>{children(device)}</div>}</DevicePreviewFrame>
      </div>
    </Panel>
  );
}
