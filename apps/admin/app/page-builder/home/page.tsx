"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../../components/AdminLayout";
import { AuthGuard } from "../../components/AuthGuard";
import { ImageUploadField } from "../../components/ImageUploadField";
import { apiFetch } from "../../lib/api";
import type { PageSection, PageSectionDataSource, PageSectionDetailResponse, PageSectionLayout, PageSectionListResponse, PageSectionType } from "./types";
import { ask } from "../../components/AskWindow";

const sectionTypes: PageSectionType[] = ["hero", "collection_grid", "category_grid", "product_grid", "banner", "content", "reviews", "faqs", "newsletter"];
const dataSources: PageSectionDataSource[] = ["manual", "featured_products", "latest_products", "sale_products", "category_products", "collections", "categories", "reviews", "faqs"];
const layouts: PageSectionLayout[] = ["grid", "carousel", "split", "full_bleed", "compact"];

const emptyForm = {
  type: "hero" as PageSectionType,
  title: "",
  subtitle: "",
  description: "",
  image: "",
  buttonText: "",
  buttonLink: "",
  dataSource: "manual" as PageSectionDataSource,
  linkedCategory: "",
  linkedProducts: "",
  linkedBanner: "",
  layout: "grid" as PageSectionLayout,
  sortOrder: "0",
  isActive: true,
  titleDisplayMode: "hidden",
  desktopColumns: "3",
  mobileColumns: "1",
  aspectRatio: "4/5",
  overlayStrength: "medium",
  showButton: true,
  imageFit: "cover",
  imageFocalPoint: "center",
  headingAlign: "center",
  gridGap: "normal",
  borderRadius: "medium"
};

type SectionForm = typeof emptyForm;

const formatLabel = (value: string) => value.replaceAll("_", " ");

const readSortOrder = (value: string) => {
  const sortOrder = Number(value);
  if (!Number.isFinite(sortOrder) || sortOrder < 0) {
    throw new Error("Sort order must be a valid number of 0 or higher.");
  }
  return sortOrder;
};

const payloadFromForm = (form: SectionForm) => ({
  pageKey: "home",
  type: form.type,
  title: form.title.trim(),
  subtitle: form.subtitle.trim(),
  description: form.description.trim(),
  image: form.image.trim(),
  buttonText: form.buttonText.trim(),
  buttonLink: form.buttonLink.trim(),
  dataSource: form.dataSource,
  linkedCategory: form.linkedCategory.trim() || null,
  linkedProducts: form.linkedProducts.split(",").map((value) => value.trim()).filter(Boolean),
  linkedBanner: form.linkedBanner.trim() || null,
  layout: form.layout,
  sortOrder: readSortOrder(form.sortOrder),
  isActive: form.isActive,
  settings: form.type === "category_grid" || form.type === "collection_grid" ? {
    titleDisplayMode: form.titleDisplayMode,
    desktopColumns: form.desktopColumns,
    mobileColumns: form.mobileColumns,
    aspectRatio: form.aspectRatio,
    overlayStrength: form.overlayStrength,
    showButton: form.showButton,
    imageFit: form.imageFit,
    imageFocalPoint: form.imageFocalPoint,
    headingAlign: form.headingAlign,
    gridGap: form.gridGap,
    borderRadius: form.borderRadius
  } : {}
});

const formFromSection = (section: PageSection): SectionForm => ({
  type: section.type,
  title: section.title,
  subtitle: section.subtitle,
  description: section.description,
  image: section.image,
  buttonText: section.buttonText,
  buttonLink: section.buttonLink,
  dataSource: section.dataSource,
  linkedCategory: typeof section.linkedCategory === "string" ? section.linkedCategory : "",
  linkedProducts: section.linkedProducts.join(", "),
  linkedBanner: typeof section.linkedBanner === "string" ? section.linkedBanner : "",
  layout: section.layout,
  sortOrder: String(section.sortOrder),
  isActive: section.isActive,
  titleDisplayMode: typeof section.settings.titleDisplayMode === "string" ? section.settings.titleDisplayMode : "hidden",
  desktopColumns: typeof section.settings.desktopColumns === "string" ? section.settings.desktopColumns : "3",
  mobileColumns: typeof section.settings.mobileColumns === "string" ? section.settings.mobileColumns : "1",
  aspectRatio: typeof section.settings.aspectRatio === "string" ? section.settings.aspectRatio : "4/5",
  overlayStrength: typeof section.settings.overlayStrength === "string" ? section.settings.overlayStrength : "medium",
  showButton: typeof section.settings.showButton === "boolean" ? section.settings.showButton : true,
  imageFit: typeof section.settings.imageFit === "string" ? section.settings.imageFit : "cover",
  imageFocalPoint: typeof section.settings.imageFocalPoint === "string" ? section.settings.imageFocalPoint : "center",
  headingAlign: typeof section.settings.headingAlign === "string" ? section.settings.headingAlign : "center",
  gridGap: typeof section.settings.gridGap === "string" ? section.settings.gridGap : "normal",
  borderRadius: typeof section.settings.borderRadius === "string" ? section.settings.borderRadius : "medium"
});

export default function HomePageBuilder() {
  const [sections, setSections] = useState<PageSection[]>([]);
  const [form, setForm] = useState<SectionForm>(emptyForm);
  const [editForm, setEditForm] = useState<SectionForm>(emptyForm);
  const [editingId, setEditingId] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isImageUploading, setIsImageUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const activeSections = sections.filter((section) => section.isActive).length;
  const inactiveSections = sections.length - activeSections;

  const loadSections = async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await apiFetch<PageSectionListResponse>("/api/page-sections?page=1&limit=100&pageKey=home&sortBy=sortOrder&sortOrder=asc");
      setSections(response.data?.sections ?? []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load Home sections");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (window.location.search.includes("section=shop-by-category")) {
      window.location.replace("/website-builder/pages/home/sections/collections");
      return;
    }
    void loadSections();
  }, []);

  const createSection = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isImageUploading) {
      setMessage("");
      setError("Please wait for the image upload to finish before saving the Home section.");
      return;
    }
    setIsSaving(true);
    setMessage("");
    setError("");
    try {
      await apiFetch<PageSectionDetailResponse>("/api/page-sections", { method: "POST", body: JSON.stringify(payloadFromForm(form)) });
      setForm(emptyForm);
      setMessage("Home section created.");
      await loadSections();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Unable to create Home section");
    } finally {
      setIsSaving(false);
    }
  };

  const saveSection = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingId) return;
    if (isImageUploading) {
      setMessage("");
      setError("Please wait for the image upload to finish before saving the Home section.");
      return;
    }
    setIsSaving(true);
    setMessage("");
    setError("");
    try {
      await apiFetch<PageSectionDetailResponse>(`/api/page-sections/${editingId}`, { method: "PATCH", body: JSON.stringify(payloadFromForm(editForm)) });
      setEditingId("");
      setMessage("Home section updated.");
      await loadSections();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to update Home section");
    } finally {
      setIsSaving(false);
    }
  };

  const toggleStatus = async (section: PageSection) => {
    setMessage("");
    setError("");
    try {
      await apiFetch<PageSectionDetailResponse>(`/api/page-sections/${section._id}/status`, { method: "PATCH", body: JSON.stringify({ isActive: !section.isActive }) });
      setMessage(`Home section ${section.isActive ? "deactivated" : "activated"}.`);
      await loadSections();
    } catch (statusError) {
      setError(statusError instanceof Error ? statusError.message : "Unable to update section status");
    }
  };

  const deleteSection = async (section: PageSection) => {
    if (!(await ask({ title: `Delete the section "${section.title || section.type}"?`, text: "It is gone from your home page, and you cannot undo this. To hide it for some time, switch it off instead.", yes: "Delete", danger: true }))) return;
    setMessage("");
    setError("");
    try {
      await apiFetch(`/api/page-sections/${section._id}`, { method: "DELETE" });
      setMessage("Home section deleted.");
      await loadSections();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete Home section");
    }
  };

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto max-w-[1800px] space-y-5 px-3 py-5 pb-24 sm:px-4 lg:px-5">
          <section className="relative overflow-hidden rounded-3xl border border-zinc-800 bg-gradient-to-br from-zinc-950 via-zinc-950 to-emerald-950/40 shadow-2xl">
            <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl" />
            <div className="relative p-5 sm:p-6 lg:p-7">
              <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.22em] text-emerald-400">Page Builder</p>
              <h1 className="font-admin-heading mt-2 text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">Home Page Builder</h1>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">Create, arrange, and publish storefront sections from one guided editor.</p>
            </div>
            <div className="grid border-t border-zinc-800 bg-zinc-900/50 sm:grid-cols-3">
              <Metric label="Total sections" value={isLoading ? "..." : String(sections.length)} tone="sky" />
              <Metric label="Active" value={isLoading ? "..." : String(activeSections)} tone="emerald" />
              <Metric label="Hidden" value={isLoading ? "..." : String(inactiveSections)} tone="amber" />
            </div>
          </section>

          <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-4 shadow-xl sm:p-6">
            <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">Step 1</p>
            <h2 className="font-admin-heading mt-1 text-xl font-semibold text-white">Create Home section</h2>
            <p className="mt-1 text-sm leading-6 text-zinc-400">Add one storefront block at a time, then adjust order below.</p>
            <form onSubmit={createSection} className="mt-5 space-y-4">
              <SectionFields form={form} onChange={(field, value) => setForm((current) => ({ ...current, [field]: value }))} onUploadingChange={setIsImageUploading} />
              <button disabled={isSaving || isImageUploading} className="min-h-12 w-full rounded-2xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500 sm:w-auto">{isImageUploading ? "Uploading image..." : isSaving ? "Saving..." : "Create section"}</button>
            </form>
          </section>

          {message ? <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm font-semibold text-emerald-300">{message}</div> : null}
          {error ? <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm font-semibold text-red-300">{error}</div> : null}

          <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-xl">
            <div className="border-b border-zinc-800 bg-zinc-900/70 p-4 sm:p-5">
              <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">Step 2</p>
              <h2 className="font-admin-heading mt-1 text-xl font-semibold text-white">Home sections</h2>
              <p className="mt-1 text-sm text-zinc-400">Sections render on storefront Home by sort order.</p>
            </div>
            <div className="divide-y divide-zinc-800">
              {isLoading ? <div className="p-8 text-center text-sm text-zinc-500">Loading Home sections...</div> : null}
              {!isLoading && sections.length ? sections.map((section) => (
                <article key={section._id} className="p-3 sm:p-4">
                  {editingId === section._id ? (
                    <form onSubmit={saveSection} className="space-y-4 rounded-3xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5">
                      <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.18em] text-emerald-400">Editing {section.title || formatLabel(section.type)}</p>
                      <SectionFields form={editForm} onChange={(field, value) => setEditForm((current) => ({ ...current, [field]: value }))} onUploadingChange={setIsImageUploading} />
                      <div className="grid gap-2 sm:flex">
                        <button disabled={isSaving || isImageUploading} className="min-h-11 rounded-2xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:bg-zinc-800 disabled:text-zinc-500">{isImageUploading ? "Uploading image..." : isSaving ? "Saving..." : "Save changes"}</button>
                        <button type="button" onClick={() => setEditingId("")} className="min-h-11 rounded-2xl border border-zinc-700 bg-zinc-900 px-5 text-sm font-semibold text-zinc-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300">Cancel</button>
                      </div>
                    </form>
                  ) : (
                    <div className="grid gap-5 rounded-3xl border border-zinc-800 bg-gradient-to-br from-zinc-950 to-zinc-900/50 p-4 transition hover:border-zinc-700 sm:p-5 lg:grid-cols-[1fr_auto] lg:items-start">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-xs font-bold uppercase text-zinc-400">{formatLabel(section.type)}</span>
                          <span className="rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-xs font-bold uppercase text-zinc-400">{formatLabel(section.dataSource)}</span>
                          <span className={`rounded-full border px-2.5 py-1 text-xs font-bold ${section.isActive ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" : "border-zinc-700 bg-zinc-900 text-zinc-500"}`}>{section.isActive ? "Active" : "Inactive"}</span>
                        </div>
                        <h3 className="font-admin-heading mt-3 text-lg font-semibold text-white">{section.title || formatLabel(section.type)}</h3>
                        <p className="mt-1 text-sm text-zinc-400">{section.subtitle || section.description || "No copy configured."}</p>
                        <p className="mt-2 text-xs font-semibold text-zinc-500">Layout {formatLabel(section.layout)} | Sort {section.sortOrder}</p>
                      </div>
                      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap lg:justify-end">
                        <button type="button" onClick={() => void toggleStatus(section)} className="min-h-11 rounded-2xl border border-zinc-700 bg-zinc-900 px-3 text-sm font-semibold text-zinc-300 transition hover:border-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300">{section.isActive ? "Deactivate" : "Activate"}</button>
                        <button type="button" onClick={() => { setEditingId(section._id); setEditForm(formFromSection(section)); }} className="min-h-11 rounded-2xl border border-zinc-700 bg-zinc-900 px-3 text-sm font-semibold text-zinc-300 transition hover:border-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300">Edit</button>
                        <button type="button" onClick={() => void deleteSection(section)} className="col-span-2 min-h-11 rounded-2xl border border-red-500/30 bg-red-500/10 px-3 text-sm font-semibold text-red-300 transition hover:bg-red-500/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300 sm:col-span-1">Delete</button>
                      </div>
                    </div>
                  )}
                </article>
              )) : null}
              {!isLoading && !sections.length ? <div className="p-8 text-center text-sm text-zinc-500">No Home sections created yet. Storefront will use fallback Home content.</div> : null}
            </div>
          </section>
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

function SectionFields({ form, onChange, onUploadingChange }: { form: SectionForm; onChange: (field: keyof SectionForm, value: string | boolean) => void; onUploadingChange: (isUploading: boolean) => void }) {
  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5">
        <p className="font-admin-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-400">Section setup</p>
        <p className="mt-1 text-xs leading-5 text-zinc-500">Choose what this block displays and where it appears.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SelectInput label="Type" value={form.type} options={sectionTypes} onChange={(value) => onChange("type", value)} />
          <SelectInput label="Data source" value={form.dataSource} options={dataSources} onChange={(value) => onChange("dataSource", value)} />
          <SelectInput label="Layout" value={form.layout} options={layouts} onChange={(value) => onChange("layout", value)} />
          <Input label="Sort order" type="number" value={form.sortOrder} onChange={(value) => onChange("sortOrder", value)} />
        </div>
      </div>

      <div className="rounded-3xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5">
        <p className="font-admin-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-400">Content</p>
        <p className="mt-1 text-xs leading-5 text-zinc-500">Add the customer-facing copy and image for this block.</p>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Input label="Title" value={form.title} onChange={(value) => onChange("title", value)} />
          <Input label="Subtitle" value={form.subtitle} onChange={(value) => onChange("subtitle", value)} />
        </div>
        <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(320px,0.8fr)]">
          <Textarea label="Description / content" value={form.description} onChange={(value) => onChange("description", value)} />
          <ImageUploadField label="Section image" value={form.image} onChange={(value) => onChange("image", value)} onUploadingChange={onUploadingChange} helperText="Upload a hero or section image from your computer, or paste a hosted image URL." />
        </div>
      </div>

      <div className="rounded-3xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5">
        <p className="font-admin-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-400">Action and linked content</p>
        <p className="mt-1 text-xs leading-5 text-zinc-500">Connect the button and optional CMS records used by this section.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <Input label="Button text" value={form.buttonText} onChange={(value) => onChange("buttonText", value)} />
          <Input label="Button link" value={form.buttonLink} onChange={(value) => onChange("buttonLink", value)} />
          <Input label="Linked category ID" value={form.linkedCategory} onChange={(value) => onChange("linkedCategory", value)} />
          <Input label="Linked product IDs" value={form.linkedProducts} onChange={(value) => onChange("linkedProducts", value)} />
          <Input label="Linked banner ID" value={form.linkedBanner} onChange={(value) => onChange("linkedBanner", value)} />
        </div>
        <div className="mt-4">
          <Checkbox label="Active on storefront" checked={form.isActive} onChange={(value) => onChange("isActive", value)} />
        </div>
      </div>

      {form.type === "category_grid" ? (
        <div className="rounded-3xl border border-emerald-500/20 bg-emerald-500/5 p-4 sm:p-5">
          <h3 className="text-sm font-semibold text-white">Shop by Collection design</h3>
          <p className="mt-1 text-xs leading-5 text-zinc-500">For the best result, use the same image ratio for every collection. For a 4:5 layout, upload images around 1200 x 1500 pixels.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SelectInput label="Title display" value={form.titleDisplayMode} options={["hidden", "always", "hover"]} onChange={(value) => onChange("titleDisplayMode", value)} />
            <SelectInput label="Desktop columns" value={form.desktopColumns} options={["2", "3", "4"]} onChange={(value) => onChange("desktopColumns", value)} />
            <SelectInput label="Mobile columns" value={form.mobileColumns} options={["1", "2"]} onChange={(value) => onChange("mobileColumns", value)} />
            <SelectInput label="Aspect ratio" value={form.aspectRatio} options={["4/5", "3/4", "1/1", "4/3"]} onChange={(value) => onChange("aspectRatio", value)} />
            <SelectInput label="Overlay strength" value={form.overlayStrength} options={["light", "medium", "dark"]} onChange={(value) => onChange("overlayStrength", value)} />
            <SelectInput label="Image fit" value={form.imageFit} options={["cover", "contain"]} onChange={(value) => onChange("imageFit", value)} />
            <SelectInput label="Image focal point" value={form.imageFocalPoint} options={["center", "top", "bottom", "left", "right"]} onChange={(value) => onChange("imageFocalPoint", value)} />
            <SelectInput label="Heading alignment" value={form.headingAlign} options={["center", "left"]} onChange={(value) => onChange("headingAlign", value)} />
            <SelectInput label="Grid gap" value={form.gridGap} options={["compact", "normal", "spacious"]} onChange={(value) => onChange("gridGap", value)} />
            <SelectInput label="Border radius" value={form.borderRadius} options={["small", "medium", "large"]} onChange={(value) => onChange("borderRadius", value)} />
            <Checkbox label="Show Shop Now button" checked={form.showButton} onChange={(value) => onChange("showButton", value)} />
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Input({ label, value, onChange, type = "text" }: { label: string; value: string; onChange: (value: string) => void; type?: string }) {
  return <label className="block"><span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span><input type={type} value={value} onChange={(event) => onChange(event.target.value)} className="min-h-12 w-full rounded-2xl border border-zinc-700 bg-zinc-950 px-3.5 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15" /></label>;
}

function SelectInput({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (value: string) => void }) {
  return <label className="block"><span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span><select value={value} onChange={(event) => onChange(event.target.value)} className="min-h-12 w-full rounded-2xl border border-zinc-700 bg-zinc-950 px-3.5 text-sm capitalize text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15">{options.map((option) => <option key={option} value={option}>{formatLabel(option)}</option>)}</select></label>;
}

function Textarea({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <label className="block"><span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span><textarea value={value} onChange={(event) => onChange(event.target.value)} rows={5} className="w-full rounded-2xl border border-zinc-700 bg-zinc-950 px-3.5 py-3 text-sm leading-6 text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15" /></label>;
}

function Checkbox({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-2xl border border-zinc-700 bg-zinc-950 px-3.5 text-sm font-semibold text-zinc-300 transition hover:border-zinc-600 focus-within:ring-2 focus-within:ring-emerald-500/30 sm:w-fit">
      <span className={`h-6 w-11 rounded-full p-0.5 transition ${checked ? "bg-emerald-500" : "bg-zinc-700"}`}>
        <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="sr-only" />
        <span className={`block h-5 w-5 rounded-full bg-white transition ${checked ? "translate-x-5" : ""}`} />
      </span>
      {label}
    </label>
  );
}

function Metric({ label, value, tone }: { label: string; value: string; tone: "emerald" | "sky" | "amber" }) {
  const toneClass = tone === "emerald" ? "text-emerald-300" : tone === "sky" ? "text-sky-300" : "text-amber-300";
  return (
    <div className="border-b border-zinc-800 px-5 py-4 sm:border-b-0 sm:border-r sm:last:border-r-0">
      <p className="font-admin-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-500">{label}</p>
      <p className={`mt-2 text-2xl font-semibold ${toneClass}`}>{value}</p>
    </div>
  );
}
