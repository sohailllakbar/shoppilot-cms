"use client";

import Link from "next/link";
import { ExternalLink, Mail, Palette, Rocket, Save, Type } from "lucide-react";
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

type NewsletterLayout = "editorial" | "split" | "minimal";
type NewsletterTone = "dark" | "light" | "soft";
type PreviewDevice = "desktop" | "tablet" | "mobile";
type EditorStep = "content" | "form" | "style" | "publish";

const editorSteps: Array<{ value: EditorStep; label: string; text: string; icon: typeof Type }> = [
  { value: "content", label: "Content", text: "Heading & copy", icon: Type },
  { value: "form", label: "Signup Form", text: "Field & incentive", icon: Mail },
  { value: "style", label: "Style", text: "Layout & tone", icon: Palette },
  { value: "publish", label: "Publish", text: "Review & save", icon: Rocket },
];

type NewsletterForm = {
  sectionName: string;
  eyebrow: string;
  heading: string;
  description: string;
  layout: NewsletterLayout;
  tone: NewsletterTone;
  incentiveText: string;
  showIncentive: boolean;
  emailPlaceholder: string;
  submitButtonText: string;
  privacyText: string;
  sortOrder: string;
  isActive: boolean;
};

const emptyForm: NewsletterForm = {
  sectionName: "Homepage Newsletter",
  eyebrow: "",
  heading: "The Style Edit, Delivered.",
  description: "New arrivals and private offers, sent with care.",
  layout: "editorial",
  tone: "dark",
  incentiveText: "",
  showIncentive: false,
  emailPlaceholder: "Enter your email address",
  submitButtonText: "Subscribe",
  privacyText: "No spam. Just curated fashion notes and store offers.",
  sortOrder: "80",
  isActive: true,
};

const oneOf = <T extends string>(value: unknown, allowed: readonly T[], fallback: T) => {
  return typeof value === "string" && allowed.includes(value as T) ? (value as T) : fallback;
};

const boolValue = (value: unknown, fallback: boolean) =>
  typeof value === "boolean" ? value : fallback;
const stringValue = (value: unknown, fallback = "") =>
  typeof value === "string" ? value : fallback;

const formFromSection = (section: PageSection): NewsletterForm => {
  const settings = section.settings ?? {};

  return {
    sectionName: stringValue(settings.sectionName, "Homepage Newsletter"),
    eyebrow: section.subtitle,
    heading: section.title || emptyForm.heading,
    description: section.description,
    layout: oneOf(
      settings.newsletterLayout,
      ["editorial", "split", "minimal"] as const,
      "editorial",
    ),
    tone: oneOf(settings.newsletterTone, ["dark", "light", "soft"] as const, "dark"),
    incentiveText: stringValue(settings.incentiveText, emptyForm.incentiveText),
    showIncentive: boolValue(settings.showIncentive, true),
    emailPlaceholder: stringValue(settings.emailPlaceholder, emptyForm.emailPlaceholder),
    submitButtonText:
      section.buttonText || stringValue(settings.submitButtonText, emptyForm.submitButtonText),
    privacyText: stringValue(settings.privacyText, emptyForm.privacyText),
    sortOrder: String(section.sortOrder),
    isActive: section.isActive,
  };
};

const payloadFromForm = (form: NewsletterForm) => ({
  pageKey: "home",
  type: "newsletter",
  title: form.heading.trim() || emptyForm.heading,
  subtitle: form.eyebrow.trim(),
  description: form.description.trim(),
  image: "",
  buttonText: form.submitButtonText.trim() || "Join Now",
  buttonLink: "",
  dataSource: "manual",
  linkedCategory: null,
  linkedProducts: [],
  linkedBanner: null,
  layout: form.layout === "split" ? "split" : form.layout === "minimal" ? "compact" : "full_bleed",
  sortOrder: Number(form.sortOrder),
  isActive: form.isActive,
  settings: {
    sectionName: form.sectionName.trim() || "Homepage Newsletter",
    newsletterLayout: form.layout,
    newsletterTone: form.tone,
    incentiveText: form.incentiveText.trim(),
    showIncentive: form.showIncentive,
    emailPlaceholder: form.emailPlaceholder.trim() || "Email address",
    submitButtonText: form.submitButtonText.trim() || "Join Now",
    privacyText: form.privacyText.trim(),
  },
});

export default function NewsletterSectionBuilderPage() {
  const [section, setSection] = useState<PageSection | null>(null);
  const [form, setForm] = useState<NewsletterForm>(emptyForm);
  const [editorStep, setEditorStep] = useState<EditorStep>("content");
  const [previewDevice, setPreviewDevice] = useState<PreviewDevice>("desktop");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const editorStepIndex = editorSteps.findIndex((step) => step.value === editorStep);

  const loadSection = async () => {
    setIsLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({
        page: "1",
        limit: "20",
        pageKey: "home",
        type: "newsletter",
        sortBy: "sortOrder",
        sortOrder: "asc",
      });
      const response = await apiFetch<PageSectionListResponse>(
        `/api/page-sections?${query.toString()}`,
      );
      const currentSection = response.data?.sections?.[0] ?? null;
      setSection(currentSection);
      setForm(currentSection ? formFromSection(currentSection) : emptyForm);
    } catch (loadError) {
      setError(
        loadError instanceof Error ? loadError.message : "Unable to load Newsletter section.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadSection();
  }, []);

  const updateForm = (field: keyof NewsletterForm, value: string | boolean) => {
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
        setMessage("Newsletter section updated.");
      } else {
        await apiFetch<PageSectionDetailResponse>("/api/page-sections", {
          method: "POST",
          body: JSON.stringify(payloadFromForm(form)),
        });
        setMessage("Newsletter section created.");
      }
      await loadSection();
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : "Unable to save Newsletter section.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-[1800px] space-y-5 px-3 py-5 pb-24 sm:px-4 lg:px-5">
          <section className="relative overflow-hidden rounded-3xl border border-zinc-800 bg-gradient-to-br from-zinc-950 via-zinc-950 to-emerald-950/40 shadow-2xl">
            <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl" />
            <div className="relative flex flex-col gap-6 p-5 sm:p-6 lg:p-7 xl:flex-row xl:items-end xl:justify-between">
              <div className="min-w-0">
                <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">
                  Website Builder / Home
                </p>
                <h1 className="font-admin-heading mt-2 text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
                  Newsletter Builder
                </h1>
                <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">
                  Create the email signup block that converts visitors into future buyers.
                </p>
              </div>
              <div className="grid w-full gap-3 sm:grid-cols-2 xl:w-auto">
                <Link
                  href="http://localhost:3000/"
                  target="_blank"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                >
                  Preview Storefront <ExternalLink className="h-4 w-4" />
                </Link>
                <Link
                  href="/newsletter"
                  className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                >
                  Subscribers
                </Link>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 border-t border-zinc-800 bg-zinc-900/60 px-5 py-3 sm:px-6">
              <StatusBadge tone={form.isActive ? "success" : "muted"}>
                {form.isActive ? "Visible" : "Hidden"}
              </StatusBadge>
              <StatusBadge tone="muted">{form.layout} layout</StatusBadge>
              <StatusBadge tone="muted">{form.tone} tone</StatusBadge>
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
            aria-label="Newsletter builder steps"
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
                Keep the message focused: one benefit, one field, one action.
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
                    className={`group flex min-w-[175px] items-center gap-3 rounded-2xl border px-3 py-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 md:min-w-0 ${active ? "border-emerald-500 bg-emerald-500/10 shadow-lg shadow-emerald-950/20" : "border-zinc-800 bg-zinc-900 hover:border-zinc-600"}`}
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
                  title="Newsletter Content"
                  description="Write the words customers see before they subscribe."
                >
                  <div className="grid gap-4 lg:grid-cols-2">
                    <Input
                      label="Section name"
                      value={form.sectionName}
                      onChange={(value) => updateForm("sectionName", value)}
                      helper="Admin-only name."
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
                    label="Short description"
                    value={form.description}
                    onChange={(value) => updateForm("description", value)}
                  />
                </BuilderBlock>
              ) : null}

              {editorStep === "form" ? (
                <BuilderBlock
                  number="2"
                  title="Offer and Form"
                  description="Make the signup feel valuable without adding clutter."
                >
                  <div className="grid gap-4 lg:grid-cols-2">
                    <Input
                      label="Email placeholder"
                      value={form.emailPlaceholder}
                      onChange={(value) => updateForm("emailPlaceholder", value)}
                    />
                    <Input
                      label="Button text"
                      value={form.submitButtonText}
                      onChange={(value) => updateForm("submitButtonText", value)}
                    />
                    <Input
                      label="Incentive text"
                      value={form.incentiveText}
                      onChange={(value) => updateForm("incentiveText", value)}
                    />
                    <Input
                      label="Privacy/helper text"
                      value={form.privacyText}
                      onChange={(value) => updateForm("privacyText", value)}
                    />
                  </div>
                  <div>
                    <Toggle
                      label="Show incentive badge"
                      checked={form.showIncentive}
                      onChange={(value) => updateForm("showIncentive", value)}
                    />
                  </div>
                </BuilderBlock>
              ) : null}

              {editorStep === "style" ? (
                <BuilderBlock
                  number="3"
                  title="Design Style"
                  description="Choose a professional layout for the Home page."
                >
                  <div className="grid gap-3 md:grid-cols-3">
                    <ChoiceCard
                      active={form.layout === "editorial"}
                      title="Editorial"
                      description="Large premium signup block with strong headline."
                      onClick={() => updateForm("layout", "editorial")}
                    />
                    <ChoiceCard
                      active={form.layout === "split"}
                      title="Split"
                      description="Copy on one side, signup form on the other."
                      onClick={() => updateForm("layout", "split")}
                    />
                    <ChoiceCard
                      active={form.layout === "minimal"}
                      title="Minimal"
                      description="Small centered signup section for quieter pages."
                      onClick={() => updateForm("layout", "minimal")}
                    />
                  </div>
                  <div className="grid gap-3 md:grid-cols-3">
                    <ChoiceCard
                      active={form.tone === "dark"}
                      title="Dark"
                      description="High contrast luxury fashion feel."
                      onClick={() => updateForm("tone", "dark")}
                    />
                    <ChoiceCard
                      active={form.tone === "soft"}
                      title="Soft"
                      description="Warm editorial fashion tone."
                      onClick={() => updateForm("tone", "soft")}
                    />
                    <ChoiceCard
                      active={form.tone === "light"}
                      title="Light"
                      description="Clean and minimal white section."
                      onClick={() => updateForm("tone", "light")}
                    />
                  </div>
                </BuilderBlock>
              ) : null}

              {editorStep === "publish" ? (
                <BuilderBlock
                  number="4"
                  title="Publish Newsletter"
                  description="Review visibility and signup content before saving."
                >
                  <Toggle
                    label="Show section on storefront"
                    checked={form.isActive}
                    onChange={(value) => updateForm("isActive", value)}
                  />
                  <div className="grid gap-3 sm:grid-cols-3">
                    <ReadinessItem
                      label="Heading"
                      value={form.heading.trim() ? "Ready" : "Missing"}
                      ready={Boolean(form.heading.trim())}
                    />
                    <ReadinessItem
                      label="Email field"
                      value={form.emailPlaceholder.trim() ? "Ready" : "Missing"}
                      ready={Boolean(form.emailPlaceholder.trim())}
                    />
                    <ReadinessItem
                      label="Status"
                      value={form.isActive ? "Visible" : "Hidden"}
                      ready={form.isActive}
                    />
                  </div>
                </BuilderBlock>
              ) : null}

              <div className="sticky bottom-3 z-20 rounded-3xl border border-zinc-700 bg-zinc-950/95 p-3 shadow-[0_-16px_40px_rgba(0,0,0,0.28)] backdrop-blur sm:p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-white">
                      Step {editorStepIndex + 1} of {editorSteps.length}
                    </p>
                    <p className="mt-1 text-xs text-zinc-500">
                      Preview updates while you move through the builder.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:flex sm:gap-3">
                    <button
                      type="button"
                      disabled={editorStepIndex === 0}
                      onClick={() =>
                        setEditorStep(editorSteps[Math.max(0, editorStepIndex - 1)]!.value)
                      }
                      className="min-h-11 rounded-2xl border border-zinc-700 px-4 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      Previous
                    </button>
                    {editorStepIndex < editorSteps.length - 1 ? (
                      <button
                        type="button"
                        onClick={() => setEditorStep(editorSteps[editorStepIndex + 1]!.value)}
                        className="min-h-11 rounded-2xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                      >
                        Continue
                      </button>
                    ) : (
                      <button
                        type="submit"
                        disabled={isSaving || isLoading}
                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:bg-zinc-700 disabled:text-zinc-400"
                      >
                        <Save className="h-4 w-4" />{" "}
                        {isSaving
                          ? "Saving..."
                          : section
                            ? "Save Newsletter"
                            : "Publish Newsletter"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </form>

            <aside className="min-w-0 overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-2xl xl:sticky xl:top-24 xl:h-fit">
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
                <NewsletterPreview form={form} device={previewDevice} />
              </div>
            </aside>
          </div>
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

function NewsletterPreview({ form, device }: { form: NewsletterForm; device: PreviewDevice }) {
  const widthClass =
    device === "mobile"
      ? "mx-auto max-w-[330px]"
      : device === "tablet"
        ? "mx-auto max-w-[620px]"
        : "w-full";
  const isLight = form.tone !== "dark";
  const shellClass =
    form.tone === "dark"
      ? "bg-[#17120f] text-white"
      : form.tone === "soft"
        ? "bg-[#f7efe4] text-[#17120f]"
        : "bg-white text-slate-950";
  const mutedClass = isLight ? "text-[#6f6257]" : "text-white/70";
  const helperClass = isLight ? "text-[#806f5f]" : "text-white/55";
  const splitGrid = device === "mobile" ? "grid-cols-1" : "grid-cols-[0.9fr_1.1fr]";
  const content = (
    <div className={form.layout === "split" && device !== "mobile" ? "text-left" : "text-center"}>
      {form.eyebrow ? (
        <p className={`text-[10px] font-semibold uppercase tracking-[0.3em] ${helperClass}`}>
          {form.eyebrow}
        </p>
      ) : null}
      <h3 className="mt-2 font-serif text-2xl font-semibold leading-tight sm:text-3xl">
        {form.heading || "The Style Edit, Delivered."}
      </h3>
      <p className={`mt-2 text-sm leading-6 ${mutedClass}`}>
        {form.description || "New arrivals and private offers, sent with care."}
      </p>
      {form.showIncentive && form.incentiveText ? (
        <span className="mt-4 inline-flex rounded-full border border-current/20 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider">
          {form.incentiveText}
        </span>
      ) : null}
    </div>
  );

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
      <section className={`${shellClass} ${form.layout === "minimal" ? "px-5 py-5" : "px-5 py-7"}`}>
        {form.layout === "split" ? (
          <div className={`grid items-center gap-5 ${splitGrid}`}>
            {content}
            <SignupFormPreview
              form={form}
              helperClass={helperClass}
              compact={device === "mobile"}
            />
          </div>
        ) : (
          <div className={`mx-auto ${form.layout === "minimal" ? "max-w-md" : "max-w-xl"}`}>
            {content}
            <div className={form.layout === "minimal" ? "mt-4" : "mt-5"}>
              <SignupFormPreview
                form={form}
                helperClass={helperClass}
                compact={device === "mobile" || form.layout === "minimal"}
              />
            </div>
          </div>
        )}
      </section>
      <div className="flex flex-wrap gap-2 border-t border-zinc-800 bg-zinc-950 px-3 py-2">
        <PreviewMeta value={form.layout} />
        <PreviewMeta value={form.tone} />
        <PreviewMeta value={form.showIncentive ? "incentive on" : "incentive off"} />
      </div>
    </div>
  );
}

function SignupFormPreview({
  form,
  helperClass,
  compact,
}: {
  form: NewsletterForm;
  helperClass: string;
  compact: boolean;
}) {
  return (
    <div className="w-full">
      <div
        className={`grid gap-2 rounded-2xl border border-[#e4d8c7] bg-white p-1.5 shadow-[0_16px_38px_rgba(23,18,15,0.10)] ${compact ? "grid-cols-1" : "grid-cols-[minmax(0,1fr)_auto]"}`}
      >
        <span className="flex h-11 min-w-0 items-center rounded-xl px-3 text-left text-sm font-normal text-[#9a8b7b]">
          {form.emailPlaceholder || "Enter your email address"}
        </span>
        <span className="flex h-11 items-center justify-center rounded-xl bg-[#17120f] px-5 text-sm font-semibold text-white">
          {form.submitButtonText || "Subscribe"}
        </span>
      </div>
      {form.privacyText ? (
        <p className={`mt-2 text-center text-[10px] leading-4 ${helperClass}`}>
          {form.privacyText}
        </p>
      ) : null}
    </div>
  );
}

function PreviewMeta({ value }: { value: string }) {
  return (
    <span className="rounded-full border border-zinc-800 bg-zinc-900 px-2 py-1 font-admin-mono text-[9px] font-semibold uppercase tracking-wider text-zinc-500">
      {value}
    </span>
  );
}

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
      className={`min-h-32 rounded-2xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${active ? "border-emerald-500 bg-emerald-500/10 text-white shadow-lg shadow-emerald-950/20" : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-600 hover:bg-zinc-800"}`}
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
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  helper?: string;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-zinc-300">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-12 w-full rounded-2xl border border-zinc-700 bg-zinc-900 px-3.5 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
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

function StatusBadge({ tone, children }: { tone: "success" | "muted"; children: React.ReactNode }) {
  const className =
    tone === "success"
      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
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
