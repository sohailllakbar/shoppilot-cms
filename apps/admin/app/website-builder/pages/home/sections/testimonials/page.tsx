"use client";

import Link from "next/link";
import { ExternalLink, Palette, Quote, Rocket, Save, Sparkles, Type } from "lucide-react";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../../../../../components/AdminLayout";
import { AuthGuard } from "../../../../../components/AuthGuard";
import { apiFetch } from "../../../../../lib/api";
import type {
  PageSection,
  PageSectionDetailResponse,
  PageSectionListResponse,
} from "../../../../../page-builder/home/types";

type TestimonialLayout = "editorial" | "cards" | "compact";
type TestimonialMotion = "showcase" | "marquee" | "float" | "static";
type TestimonialTone = "warm" | "light" | "dark";
type TestimonialSpeed = "slow" | "normal" | "fast";
type HeadingAlign = "center" | "left";
type PreviewDevice = "desktop" | "tablet" | "mobile";
type EditorStep = "content" | "style" | "motion" | "publish";

const editorSteps: Array<{ value: EditorStep; label: string; text: string; icon: typeof Type }> = [
  { value: "content", label: "Content", text: "Heading & copy", icon: Type },
  { value: "style", label: "Style", text: "Layout & mood", icon: Palette },
  { value: "motion", label: "Motion", text: "Animation & CTA", icon: Sparkles },
  { value: "publish", label: "Publish", text: "Review & save", icon: Rocket },
];

type Testimonial = {
  _id: string;
  customerName?: string | null;
  rating: number;
  title?: string | null;
  comment?: string | null;
  product?: { name?: string | null; images?: string[] | null } | string | null;
  images?: string[] | null;
};

type TestimonialsResponse = {
  reviews: Testimonial[];
};

type TestimonialsForm = {
  sectionName: string;
  eyebrow: string;
  heading: string;
  description: string;
  showDescription: boolean;
  layout: TestimonialLayout;
  motion: TestimonialMotion;
  tone: TestimonialTone;
  speed: TestimonialSpeed;
  headingAlign: HeadingAlign;
  limit: string;
  buttonText: string;
  buttonLink: string;
  sortOrder: string;
  isActive: boolean;
};

const emptyForm: TestimonialsForm = {
  sectionName: "Homepage Testimonials",
  eyebrow: "Verified Style Notes",
  heading: "Loved in Real Life",
  description: "Honest customer feedback from shoppers who styled, wore, and came back for more.",
  showDescription: true,
  layout: "editorial",
  motion: "marquee",
  tone: "warm",
  speed: "slow",
  headingAlign: "center",
  limit: "6",
  buttonText: "",
  buttonLink: "",
  sortOrder: "70",
  isActive: true,
};

const oneOf = <T extends string>(value: unknown, allowed: readonly T[], fallback: T) => {
  return typeof value === "string" && allowed.includes(value as T) ? (value as T) : fallback;
};

const boolValue = (value: unknown, fallback: boolean) =>
  typeof value === "boolean" ? value : fallback;
const stringValue = (value: unknown, fallback = "") =>
  typeof value === "string" ? value : fallback;
const numberString = (value: unknown, fallback: string) =>
  typeof value === "number" || typeof value === "string" ? String(value) : fallback;

const formFromSection = (section: PageSection): TestimonialsForm => {
  const settings = section.settings ?? {};

  return {
    sectionName: stringValue(settings.sectionName, "Homepage Testimonials"),
    eyebrow: section.subtitle === "Customer stories" ? "Verified reviews" : section.subtitle,
    heading:
      section.title === "Loved by customers"
        ? "Style Customers Trust"
        : section.title || "Style Customers Trust",
    description:
      section.description ===
      "Real feedback from approved customer reviews selected for the storefront."
        ? "Real customer feedback that gives new shoppers confidence before they buy."
        : section.description,
    showDescription: boolValue(settings.showDescription, true),
    layout: oneOf(
      settings.testimonialLayout,
      ["editorial", "cards", "compact"] as const,
      "editorial",
    ),
    motion: oneOf(
      settings.testimonialMotion,
      ["showcase", "marquee", "float", "static"] as const,
      "showcase",
    ),
    tone: oneOf(settings.testimonialTone, ["warm", "light", "dark"] as const, "warm"),
    speed: oneOf(settings.testimonialSpeed, ["slow", "normal", "fast"] as const, "normal"),
    headingAlign: oneOf(settings.headingAlign, ["center", "left"] as const, "center"),
    limit: numberString(settings.testimonialLimit, "6"),
    buttonText: section.buttonText,
    buttonLink: section.buttonLink,
    sortOrder: String(section.sortOrder),
    isActive: section.isActive,
  };
};

const payloadFromForm = (form: TestimonialsForm) => ({
  pageKey: "home",
  type: "reviews",
  title: form.heading.trim() || "Style Customers Trust",
  subtitle: form.eyebrow.trim(),
  description: form.showDescription ? form.description.trim() : "",
  image: "",
  buttonText: form.buttonText.trim(),
  buttonLink: form.buttonLink.trim(),
  dataSource: "reviews",
  linkedCategory: null,
  linkedProducts: [],
  linkedBanner: null,
  layout: form.layout === "compact" ? "compact" : "grid",
  sortOrder: Number(form.sortOrder),
  isActive: form.isActive,
  settings: {
    sectionName: form.sectionName.trim() || "Homepage Testimonials",
    showDescription: form.showDescription,
    testimonialLayout: form.layout,
    testimonialMotion: form.motion,
    testimonialTone: form.tone,
    testimonialSpeed: form.speed,
    headingAlign: form.headingAlign,
    testimonialLimit: Number(form.limit),
  },
});

const ratingStars = (rating: number) =>
  "★".repeat(Math.max(1, Math.min(5, Math.round(rating || 5))));

export default function TestimonialsBuilderPage() {
  const [section, setSection] = useState<PageSection | null>(null);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [form, setForm] = useState<TestimonialsForm>(emptyForm);
  const [editorStep, setEditorStep] = useState<EditorStep>("content");
  const [previewDevice, setPreviewDevice] = useState<PreviewDevice>("desktop");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const editorStepIndex = editorSteps.findIndex((step) => step.value === editorStep);

  const loadData = async () => {
    setIsLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({
        page: "1",
        limit: "20",
        pageKey: "home",
        type: "reviews",
        sortBy: "sortOrder",
        sortOrder: "asc",
      });
      const [sectionResponse, testimonialsResponse] = await Promise.all([
        apiFetch<PageSectionListResponse>(`/api/page-sections?${query.toString()}`),
        apiFetch<TestimonialsResponse>("/api/reviews/testimonials?limit=12", { token: null }),
      ]);
      const currentSection = sectionResponse.data?.sections?.[0] ?? null;
      setSection(currentSection);
      setForm(currentSection ? formFromSection(currentSection) : emptyForm);
      setTestimonials(testimonialsResponse.data?.reviews ?? []);
    } catch (loadError) {
      setError(
        loadError instanceof Error ? loadError.message : "Unable to load Testimonials builder.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const updateForm = (field: keyof TestimonialsForm, value: string | boolean) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const saveSection = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setMessage("");
    setError("");
    try {
      if (section) {
        await apiFetch<PageSectionDetailResponse>(`/api/page-sections/${section._id}`, {
          method: "PATCH",
          body: JSON.stringify(payloadFromForm(form)),
        });
        setMessage("Testimonials section updated.");
      } else {
        await apiFetch<PageSectionDetailResponse>("/api/page-sections", {
          method: "POST",
          body: JSON.stringify(payloadFromForm(form)),
        });
        setMessage("Testimonials section created.");
      }
      await loadData();
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : "Unable to save Testimonials section.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const visibleTestimonials = testimonials.slice(0, Number(form.limit) || 6);

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-[1800px] space-y-5 px-3 py-5 pb-24 sm:px-4 lg:px-5">
          <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-xl">
            <div className="flex flex-col gap-6 bg-gradient-to-br from-zinc-950 via-zinc-950 to-emerald-950/40 p-5 sm:p-6 lg:p-7 xl:flex-row xl:items-end xl:justify-between">
              <div className="min-w-0">
                <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">
                  Website Builder / Home
                </p>
                <h1 className="font-admin-heading mt-2 text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
                  Testimonials Builder
                </h1>
                <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">
                  Build a polished Home page review section from approved and featured customer
                  feedback.
                </p>
              </div>
              <div className="grid w-full gap-3 sm:grid-cols-2 xl:w-auto">
                <Link
                  href="/reviews#create-review"
                  className="inline-flex min-h-12 items-center justify-center rounded-2xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                >
                  Create Review
                </Link>
                <Link
                  href="http://localhost:3000/"
                  target="_blank"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                >
                  Preview Storefront <ExternalLink className="h-4 w-4" />
                </Link>
                <Link
                  href="/reviews"
                  className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 sm:col-span-2"
                >
                  Manage Reviews
                </Link>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 border-t border-zinc-800 bg-zinc-900/60 px-5 py-3 sm:px-6">
              <StatusBadge tone={form.isActive ? "success" : "muted"}>
                {form.isActive ? "Visible" : "Hidden"}
              </StatusBadge>
              <StatusBadge tone={testimonials.length ? "success" : "warning"}>
                {testimonials.length} featured reviews
              </StatusBadge>
              <StatusBadge tone="muted">{form.layout} layout</StatusBadge>
            </div>
          </section>

          {message ? (
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-semibold text-emerald-400">
              {message}
            </div>
          ) : null}
          {error ? (
            <div className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-400">
              {error}
            </div>
          ) : null}

          <nav
            aria-label="Testimonials builder steps"
            className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-xl"
          >
            <div className="border-b border-zinc-800 bg-zinc-900 px-5 py-4">
              <p className="font-admin-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-emerald-400">
                Build Workflow
              </p>
              <h2 className="font-admin-heading mt-1 text-lg font-semibold text-white">
                Edit one part at a time
              </h2>
              <p className="mt-1 text-sm text-zinc-500">
                Approved featured reviews feed this section automatically.
              </p>
            </div>
            <div className="flex gap-2 overflow-x-auto p-3 md:grid md:grid-cols-4 md:gap-3 md:p-4">
              {editorSteps.map((step, index) => {
                const Icon = step.icon;
                const active = editorStep === step.value;
                return (
                  <button
                    key={step.value}
                    type="button"
                    aria-current={active ? "step" : undefined}
                    onClick={() => setEditorStep(step.value)}
                    className={`group flex min-w-[175px] items-center gap-3 rounded-2xl border px-3 py-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 md:min-w-0 ${active ? "border-emerald-500 bg-emerald-500/10" : "border-zinc-800 bg-zinc-900 hover:border-zinc-600"}`}
                  >
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${active ? "border-emerald-500 bg-emerald-500 text-zinc-950" : "border-zinc-700 bg-zinc-950 text-zinc-500"}`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0">
                      <span
                        className={`block text-sm font-semibold ${active ? "text-white" : "text-zinc-300"}`}
                      >
                        {index + 1}. {step.label}
                      </span>
                      <span className="mt-0.5 block truncate text-[11px] text-zinc-500">
                        {step.text}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(380px,440px)]">
            <form onSubmit={saveSection} className="space-y-5">
              {editorStep === "content" ? (
                <BuilderBlock
                  number="1"
                  title="Section Content"
                  description="Name this Home page block and write the text customers will see."
                >
                  <div className="grid gap-4 lg:grid-cols-2">
                    <Input
                      label="Section name"
                      value={form.sectionName}
                      onChange={(value) => updateForm("sectionName", value)}
                      helper="Admin-only name for easy management."
                    />
                    <Input
                      label="Sort order"
                      type="number"
                      value={form.sortOrder}
                      onChange={(value) => updateForm("sortOrder", value)}
                    />
                    <Input
                      label="Eyebrow / small label"
                      value={form.eyebrow}
                      onChange={(value) => updateForm("eyebrow", value)}
                    />
                    <Input
                      label="Heading"
                      value={form.heading}
                      onChange={(value) => updateForm("heading", value)}
                    />
                  </div>
                  <Textarea
                    label="Description"
                    value={form.description}
                    onChange={(value) => updateForm("description", value)}
                  />
                  <div>
                    <Toggle
                      label="Show description"
                      checked={form.showDescription}
                      onChange={(value) => updateForm("showDescription", value)}
                    />
                  </div>
                </BuilderBlock>
              ) : null}

              {editorStep === "style" ? (
                <BuilderBlock
                  number="2"
                  title="Design Style"
                  description="Choose the structure and color mood for this customer proof section."
                >
                  <div className="grid gap-3 md:grid-cols-3">
                    <ChoiceCard
                      active={form.layout === "editorial"}
                      title="Editorial Story"
                      description="Large premium quote with supporting customer cards."
                      onClick={() => updateForm("layout", "editorial")}
                    />
                    <ChoiceCard
                      active={form.layout === "cards"}
                      title="Animated Cards"
                      description="Clean card wall for stores with multiple reviews."
                      onClick={() => updateForm("layout", "cards")}
                    />
                    <ChoiceCard
                      active={form.layout === "compact"}
                      title="Compact Proof"
                      description="Small proof cards when the Home page is already busy."
                      onClick={() => updateForm("layout", "compact")}
                    />
                  </div>
                  <div className="grid gap-4 lg:grid-cols-3">
                    <Select
                      label="Color mood"
                      value={form.tone}
                      onChange={(value) => updateForm("tone", value)}
                      options={[
                        ["warm", "Warm fashion"],
                        ["light", "Clean white"],
                        ["dark", "Premium dark"],
                      ]}
                    />
                    <Select
                      label="Heading alignment"
                      value={form.headingAlign}
                      onChange={(value) => updateForm("headingAlign", value)}
                      options={[
                        ["center", "Center"],
                        ["left", "Left"],
                      ]}
                    />
                    <Select
                      label="Testimonials to show"
                      value={form.limit}
                      onChange={(value) => updateForm("limit", value)}
                      options={[
                        ["3", "3"],
                        ["4", "4"],
                        ["6", "6"],
                        ["8", "8"],
                        ["12", "12"],
                      ]}
                    />
                  </div>
                </BuilderBlock>
              ) : null}

              {editorStep === "motion" ? (
                <BuilderBlock
                  number="3"
                  title="Animation & CTA"
                  description="Use soft motion to make the section feel alive without distracting customers."
                >
                  <div className="grid gap-3 sm:grid-cols-2">
                    <ChoiceCard
                      active={form.motion === "showcase"}
                      title="Showcase"
                      description="Animated hero quote with supporting cards beside it."
                      onClick={() => updateForm("motion", "showcase")}
                    />
                    <ChoiceCard
                      active={form.motion === "marquee"}
                      title="Moving Rows"
                      description="Testimonials glide across the section like a modern brand wall."
                      onClick={() => updateForm("motion", "marquee")}
                    />
                    <ChoiceCard
                      active={form.motion === "float"}
                      title="Soft Float"
                      description="Cards rise in gently with subtle premium motion."
                      onClick={() => updateForm("motion", "float")}
                    />
                    <ChoiceCard
                      active={form.motion === "static"}
                      title="No Motion"
                      description="Use this for quieter pages or reduced campaign motion."
                      onClick={() => updateForm("motion", "static")}
                    />
                  </div>
                  <div className="grid gap-4 lg:grid-cols-3">
                    <Select
                      label="Animation speed"
                      value={form.speed}
                      onChange={(value) => updateForm("speed", value)}
                      options={[
                        ["slow", "Slow"],
                        ["normal", "Normal"],
                        ["fast", "Fast"],
                      ]}
                    />
                    <Input
                      label="Button text optional"
                      value={form.buttonText}
                      onChange={(value) => updateForm("buttonText", value)}
                      placeholder="View all reviews"
                    />
                    <Input
                      label="Button link optional"
                      value={form.buttonLink}
                      onChange={(value) => updateForm("buttonLink", value)}
                      placeholder="/reviews"
                    />
                  </div>
                </BuilderBlock>
              ) : null}

              {editorStep === "publish" ? (
                <BuilderBlock
                  number="4"
                  title="Publish Testimonials"
                  description="Review visibility and available customer proof before saving."
                >
                  <Toggle
                    label="Show section on storefront"
                    checked={form.isActive}
                    onChange={(value) => updateForm("isActive", value)}
                  />
                  <div className="grid gap-3 sm:grid-cols-3">
                    <ReadinessItem
                      label="Featured reviews"
                      value={`${testimonials.length} available`}
                      ready={testimonials.length > 0}
                    />
                    <ReadinessItem
                      label="Heading"
                      value={form.heading.trim() ? "Ready" : "Missing"}
                      ready={Boolean(form.heading.trim())}
                    />
                    <ReadinessItem
                      label="Status"
                      value={form.isActive ? "Visible" : "Hidden"}
                      ready={form.isActive}
                    />
                  </div>
                </BuilderBlock>
              ) : null}

              <div className="sticky bottom-3 z-20 rounded-3xl border border-zinc-700 bg-zinc-950/95 p-3 sm:p-4 shadow-[0_-16px_40px_rgba(0,0,0,0.28)] backdrop-blur">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-white">
                      Step {editorStepIndex + 1} of {editorSteps.length}
                    </p>
                    <p className="mt-1 text-xs text-zinc-500">
                      Changes are kept while you move through the builder.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:flex sm:gap-3">
                    <button
                      type="button"
                      disabled={editorStepIndex === 0}
                      onClick={() =>
                        setEditorStep(editorSteps[Math.max(0, editorStepIndex - 1)]!.value)
                      }
                      className="min-h-11 rounded-2xl border border-zinc-700 px-4 text-sm font-semibold text-zinc-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 transition hover:bg-zinc-900 disabled:cursor-not-allowed disabled:opacity-35 sm:flex-none"
                    >
                      Previous
                    </button>
                    {editorStepIndex < editorSteps.length - 1 ? (
                      <button
                        type="button"
                        onClick={() => setEditorStep(editorSteps[editorStepIndex + 1]!.value)}
                        className="min-h-11 rounded-2xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 transition hover:bg-emerald-400 sm:flex-none"
                      >
                        Continue
                      </button>
                    ) : (
                      <button
                        type="submit"
                        disabled={isSaving || isLoading}
                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 transition hover:bg-emerald-400 disabled:bg-zinc-700 disabled:text-zinc-400 sm:flex-none"
                      >
                        <Save className="h-4 w-4" />{" "}
                        {isSaving
                          ? "Saving..."
                          : section
                            ? "Save Testimonials"
                            : "Publish Testimonials"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </form>

            <aside className="min-w-0 space-y-5 xl:sticky xl:top-24 xl:h-fit">
              <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl">
                <div className="border-b border-zinc-800 bg-zinc-900 p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-admin-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-emerald-400">
                        Responsive Canvas
                      </p>
                      <h2 className="font-admin-heading mt-1 text-xl font-semibold text-white">
                        Live Preview
                      </h2>
                    </div>
                    <div className="grid grid-cols-3 gap-1 rounded-2xl bg-zinc-950 p-1 text-xs font-semibold">
                      {(["desktop", "tablet", "mobile"] as PreviewDevice[]).map((device) => (
                        <button
                          key={device}
                          type="button"
                          onClick={() => setPreviewDevice(device)}
                          className={`min-h-10 rounded-xl px-3 py-2 capitalize transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${previewDevice === device ? "bg-emerald-500 text-zinc-950" : "text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200"}`}
                        >
                          {device}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="bg-zinc-950 p-4 sm:p-5">
                  <TestimonialsPreview
                    form={form}
                    testimonials={visibleTestimonials}
                    device={previewDevice}
                  />
                </div>
              </section>

              <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-4 shadow-xl sm:p-5">
                <p className="text-sm font-semibold text-white">Available featured testimonials</p>
                <p className="mt-1 text-sm leading-6 text-zinc-500">
                  {testimonials.length} approved + featured reviews are available for this section.
                </p>
                <div className="mt-4 space-y-3">
                  {testimonials.length ? (
                    testimonials
                      .slice(0, 4)
                      .map((testimonial) => (
                        <MiniReview key={testimonial._id} testimonial={testimonial} />
                      ))
                  ) : (
                    <p className="rounded-2xl border border-dashed border-zinc-700 p-4 text-sm font-semibold text-zinc-500">
                      No approved featured reviews yet. Go to Reviews, approve a review, and turn on
                      Featured.
                    </p>
                  )}
                </div>
              </section>
            </aside>
          </div>
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

function TestimonialsPreview({
  form,
  testimonials,
  device,
}: {
  form: TestimonialsForm;
  testimonials: Testimonial[];
  device: PreviewDevice;
}) {
  const widthClass =
    device === "mobile"
      ? "mx-auto max-w-[330px]"
      : device === "tablet"
        ? "mx-auto max-w-[620px]"
        : "w-full";
  const previewItems = testimonials.length ? testimonials : previewFallbackTestimonials;
  const shellClass =
    form.tone === "dark"
      ? "bg-slate-950 text-white"
      : form.tone === "light"
        ? "bg-white text-slate-950"
        : "bg-[#f7efe4] text-[#17120f]";
  const mutedClass =
    form.tone === "dark"
      ? "text-white/60"
      : form.tone === "light"
        ? "text-slate-500"
        : "text-[#6f6257]";
  const labelClass =
    form.tone === "dark"
      ? "text-[#d6b98f]"
      : form.tone === "light"
        ? "text-slate-500"
        : "text-[#806f5f]";
  const previewLimit = Math.min(Number(form.limit) || 6, 8);
  const shownItems = previewItems.slice(0, previewLimit);
  const cardTone =
    form.tone === "dark"
      ? "border-white/10 bg-white/[0.06] text-white"
      : form.tone === "light"
        ? "border-slate-200 bg-slate-50 text-slate-950"
        : "border-[#e4d8c7] bg-white/80 text-[#17120f]";
  const editorialGrid = device === "desktop" ? "grid-cols-[1.25fr_0.75fr]" : "grid-cols-1";
  const cardsGrid = device === "mobile" ? "grid-cols-1" : "grid-cols-2";

  return (
    <div
      className={`${widthClass} overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 shadow-2xl transition-all duration-300`}
    >
      <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-950 px-3 py-2">
        <div className="flex gap-1.5">
          <span className="h-2 w-2 rounded-full bg-red-400/70" />
          <span className="h-2 w-2 rounded-full bg-amber-400/70" />
          <span className="h-2 w-2 rounded-full bg-emerald-400/70" />
        </div>
        <span className="font-admin-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-zinc-500">
          {device} storefront
        </span>
      </div>
      <section className={`overflow-hidden p-5 ${shellClass}`}>
        <div className={form.headingAlign === "center" ? "text-center" : "text-left"}>
          {form.eyebrow ? (
            <p className={`text-[10px] font-semibold uppercase tracking-[0.28em] ${labelClass}`}>
              {form.eyebrow}
            </p>
          ) : null}
          <h3 className="mt-2 font-serif text-2xl font-semibold leading-tight">
            {form.heading || "Loved in Real Life"}
          </h3>
          {form.showDescription && form.description ? (
            <p
              className={`mt-3 text-xs leading-5 ${form.headingAlign === "center" ? "mx-auto max-w-sm" : ""} ${mutedClass}`}
            >
              {form.description}
            </p>
          ) : null}
        </div>
        {form.motion === "marquee" ? (
          <div className="relative mt-5 overflow-hidden">
            <div className="flex w-max gap-3">
              {[...shownItems, ...shownItems].slice(0, 6).map((testimonial, index) => (
                <PreviewReviewCard
                  key={`${testimonial._id}-${index}`}
                  testimonial={testimonial}
                  className={`w-[220px] ${cardTone}`}
                />
              ))}
            </div>
          </div>
        ) : form.layout === "editorial" ? (
          <div className={`mt-5 grid gap-3 ${editorialGrid}`}>
            <PreviewReviewCard
              testimonial={shownItems[0] ?? previewFallbackTestimonials[0]!}
              className={`${cardTone} p-5`}
              featured
            />
            <div className="grid gap-3">
              {shownItems.slice(1, 3).map((testimonial) => (
                <PreviewReviewCard
                  key={testimonial._id}
                  testimonial={testimonial}
                  className={cardTone}
                  compact
                />
              ))}
            </div>
          </div>
        ) : form.layout === "compact" ? (
          <div className="mt-5 grid gap-2">
            {shownItems.slice(0, device === "mobile" ? 3 : 4).map((testimonial) => (
              <PreviewReviewCard
                key={testimonial._id}
                testimonial={testimonial}
                className={cardTone}
                compact
              />
            ))}
          </div>
        ) : (
          <div className={`mt-5 grid gap-3 ${cardsGrid}`}>
            {shownItems.slice(0, device === "mobile" ? 3 : 4).map((testimonial) => (
              <PreviewReviewCard
                key={testimonial._id}
                testimonial={testimonial}
                className={cardTone}
              />
            ))}
          </div>
        )}

        {form.buttonText ? (
          <div className={`mt-5 ${form.headingAlign === "center" ? "text-center" : "text-left"}`}>
            <span className="inline-flex rounded-xl border border-current px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.18em]">
              {form.buttonText}
            </span>
          </div>
        ) : null}
      </section>
      <div className="flex flex-wrap gap-2 border-t border-zinc-800 bg-zinc-950 px-3 py-2">
        <PreviewMeta value={form.layout} />
        <PreviewMeta value={form.motion} />
        <PreviewMeta value={`${form.speed} speed`} />
        <PreviewMeta value={`${Math.min(previewLimit, shownItems.length)} shown`} />
      </div>
    </div>
  );
}

function PreviewReviewCard({
  testimonial,
  className,
  compact = false,
  featured = false,
}: {
  testimonial: Testimonial;
  className: string;
  compact?: boolean;
  featured?: boolean;
}) {
  return (
    <article
      className={`rounded-2xl border p-4 shadow-[0_14px_36px_rgba(15,23,42,0.08)] ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <Quote className={`${featured ? "h-8 w-8" : "h-5 w-5"} shrink-0 opacity-20`} />
        <p className="text-[10px] tracking-wider text-amber-400">
          {ratingStars(testimonial.rating)}
        </p>
      </div>
      <p
        className={`${compact ? "line-clamp-2 text-xs leading-5" : featured ? "line-clamp-4 text-lg leading-7" : "line-clamp-4 text-sm leading-6"} mt-3 font-serif opacity-90`}
      >
        &quot;{testimonial.comment || testimonial.title || "Beautiful quality and fast delivery."}
        &quot;
      </p>
      <div className="mt-4 flex items-center gap-2">
        <span className="grid h-7 w-7 place-items-center rounded-full bg-current/10 text-[10px] font-semibold">
          {(testimonial.customerName || "V").charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold">
            {testimonial.customerName || "Verified customer"}
          </p>
          <p className="text-[9px] uppercase tracking-wider opacity-50">Verified buyer</p>
        </div>
      </div>
    </article>
  );
}

function PreviewMeta({ value }: { value: string }) {
  return (
    <span className="rounded-full border border-zinc-800 bg-zinc-900 px-2 py-1 font-admin-mono text-[9px] font-semibold uppercase tracking-wider text-zinc-500">
      {value}
    </span>
  );
}

function MiniReview({ testimonial }: { testimonial: Testimonial }) {
  const product =
    testimonial.product && typeof testimonial.product !== "string" ? testimonial.product.name : "";
  return (
    <article className="rounded-2xl border border-zinc-800 bg-zinc-900 p-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-amber-400">{ratingStars(testimonial.rating)}</p>
        <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-[10px] font-semibold uppercase text-emerald-400">
          Ready
        </span>
      </div>
      <p className="mt-2 line-clamp-2 text-sm font-semibold text-white">
        {testimonial.title || testimonial.comment || "Customer feedback"}
      </p>
      <p className="mt-1 text-xs text-zinc-500">
        {testimonial.customerName || "Verified customer"}
        {product ? ` • ${product}` : ""}
      </p>
    </article>
  );
}

const previewFallbackTestimonials: Testimonial[] = [
  {
    _id: "preview-1",
    customerName: "Ayesha Khan",
    rating: 5,
    title: "Beautiful quality",
    comment: "The fabric feels premium and the delivery was quick. I would happily order again.",
  },
  {
    _id: "preview-2",
    customerName: "Sara Ahmed",
    rating: 5,
    title: "Perfect fit",
    comment: "The outfit looked exactly like the photos and the stitching was clean.",
  },
  {
    _id: "preview-3",
    customerName: "Mina R.",
    rating: 4,
    title: "Loved the packaging",
    comment: "The order arrived neatly packed and the colors were beautiful.",
  },
];

function BuilderBlock({
  number,
  title,
  description,
  children,
}: {
  number: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-xl">
      <div className="flex gap-4 border-b border-zinc-800 bg-zinc-900 px-5 py-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-sm font-semibold text-emerald-400">
          {number}
        </span>
        <div className="min-w-0">
          <h2 className="font-admin-heading text-xl font-semibold text-white">{title}</h2>
          <p className="mt-1 text-sm leading-6 text-zinc-500">{description}</p>
        </div>
      </div>
      <div className="space-y-4 p-4 sm:p-5">{children}</div>
    </section>
  );
}

function ChoiceCard({
  active,
  title,
  description,
  onClick,
}: {
  active: boolean;
  title: string;
  description: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-32 rounded-2xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${active ? "border-emerald-500 bg-emerald-500/10 text-white" : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-600 hover:bg-zinc-800"}`}
    >
      <span className="text-sm font-semibold">{title}</span>
      <span
        className={`mt-2 block text-xs leading-5 ${active ? "text-emerald-100/70" : "text-zinc-500"}`}
      >
        {description}
      </span>
    </button>
  );
}

function Input({
  label,
  value,
  onChange,
  type = "text",
  helper,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  helper?: string;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-zinc-300">{label}</span>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-12 w-full rounded-2xl border border-zinc-700 bg-zinc-900 px-3.5 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
      />
      {helper ? <span className="mt-1 block text-xs leading-5 text-zinc-500">{helper}</span> : null}
    </label>
  );
}

function Textarea({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-zinc-300">{label}</span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={4}
        className="w-full resize-none rounded-2xl border border-zinc-700 bg-zinc-900 px-3.5 py-3 text-sm leading-6 text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
      />
    </label>
  );
}

function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Array<[string, string]>;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-zinc-300">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-12 w-full rounded-2xl border border-zinc-700 bg-zinc-900 px-3.5 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
      >
        {options.map(([optionValue, labelText]) => (
          <option key={optionValue} value={optionValue}>
            {labelText}
          </option>
        ))}
      </select>
    </label>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900 px-4 py-3 transition hover:border-zinc-700 focus-within:ring-2 focus-within:ring-emerald-500/30">
      <span className="text-sm font-semibold text-zinc-300">{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-4 w-4 accent-emerald-500"
      />
    </label>
  );
}

function StatusBadge({
  tone,
  children,
}: {
  tone: "success" | "warning" | "muted";
  children: React.ReactNode;
}) {
  const className =
    tone === "success"
      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
      : tone === "warning"
        ? "border-amber-500/40 bg-amber-500/10 text-amber-300"
        : "border-zinc-700 bg-zinc-800 text-zinc-400";
  return (
    <span
      className={`rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-wider ${className}`}
    >
      {children}
    </span>
  );
}

function ReadinessItem({ label, value, ready }: { label: string; value: string; ready: boolean }) {
  return (
    <div
      className={`rounded-2xl border p-3 ${ready ? "border-emerald-500/30 bg-emerald-500/10" : "border-amber-500/30 bg-amber-500/10"}`}
    >
      <span className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
        {label}
      </span>
      <span
        className={`mt-1 block text-sm font-semibold ${ready ? "text-emerald-400" : "text-amber-300"}`}
      >
        {value}
      </span>
    </div>
  );
}
