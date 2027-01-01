"use client";

import {
  alignForPosition,
  contrastRatio,
  createDefaultConfig,
  overlayForText,
  heroPositions,
  publishProblems,
  type HeroPosition,
  type PlacementSuggestion, say
} from "@shoppilot/shared";
import { ArrowLeft, ArrowRight, CheckCircle2, Loader2, Rocket, Save, Sparkles, TriangleAlert } from "lucide-react";
import { useEffect, useState } from "react";
import { analyzeImageUrl } from "../../../../../hero-kit/analyzeImage";
import { ImagePicker } from "./ImagePicker";
import { LinkPicker } from "./LinkPicker";
import { StyleGallery } from "./StyleGallery";
import { Field, Notice, SelectInput, Segmented, TextArea, TextInput, buttonClass, useEditor } from "./ui";

const STEPS = ["Design", "Photo", "Words", "Preview", "Publish"] as const;

const positionLabels: Record<HeroPosition, string> = {
  top_left: "Top left",
  get top_center() { return say("Top centre"); },
  top_right: "Top right",
  center_left: "Middle left",
  center: "Middle",
  center_right: "Middle right",
  bottom_left: "Bottom left",
  get bottom_center() { return say("Bottom centre"); },
  bottom_right: "Bottom right"
};

const strengthOptions = [
  { value: "light", label: "Light" },
  { value: "balanced", label: "Balanced" },
  { value: "strong", label: "Strong" }
] as const;

type Props = {
  onPickStyle: (id: string) => void;
  onUploadBusy: (busy: boolean) => void;
  onSaveDraft: () => void;
  onPublish: () => void;
  onOpenAdvanced: () => void;
  saving: boolean;
  publishing: boolean;
  canSave: boolean;
};

/**
 * Guided Mode: five plain steps that edit the *same* hero configuration the
 * advanced panels edit. It only writes the fields it owns (the style when the
 * merchant asks for one, the photo, the words, the text position, overlay
 * strength). Nothing here resets what Advanced Mode set, and switching back
 * and forth loses nothing.
 */
export function GuidedMode({ onPickStyle, onUploadBusy, onSaveDraft, onPublish, onOpenAdvanced, saving, publishing, canSave }: Props) {
  const editor = useEditor();
  const { config, set, update } = editor;
  const [step, setStep] = useState(0);
  const [suggestion, setSuggestion] = useState<PlacementSuggestion | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [applied, setApplied] = useState(false);

  const photo = config.background.images.desktop;
  const photoUrl = photo?.url ?? null;

  // Look at the photo whenever it changes. A failure just means no suggestion.
  useEffect(() => {
    setSuggestion(null);
    setApplied(false);
    if (!photoUrl) return undefined;
    let cancelled = false;
    setAnalyzing(true);
    void analyzeImageUrl(photoUrl).then((result) => {
      if (cancelled) return;
      setSuggestion(result);
      setAnalyzing(false);
    });
    return () => {
      cancelled = true;
    };
  }, [photoUrl]);

  const applySuggestion = () => {
    if (!suggestion) return;
    update((draft) => {
      draft.responsive.base.contentPosition = suggestion.position;
      draft.responsive.base.textAlign = alignForPosition(suggestion.position);
      draft.overlay = overlayForText(suggestion.textTone, suggestion.overlay);
      const fresh = createDefaultConfig();
      if (suggestion.textTone === "dark") {
        draft.typography.headingColor = "#111827";
        draft.typography.descriptionColor = "#1f2937";
        draft.typography.eyebrowColor = "#111827";
        // Buttons must follow the text colour, or the second one disappears on a light tint.
        draft.buttons.primary = { ...draft.buttons.primary, background: "#111827", color: "#ffffff", borderColor: "#111827" };
        draft.buttons.secondary = { ...draft.buttons.secondary, color: "#111827", borderColor: "#111827" };
      } else {
        draft.typography.headingColor = fresh.typography.headingColor;
        draft.typography.descriptionColor = fresh.typography.descriptionColor;
        draft.typography.eyebrowColor = fresh.typography.eyebrowColor;
        draft.buttons.primary = { ...draft.buttons.primary, background: fresh.buttons.primary.background, color: fresh.buttons.primary.color, borderColor: fresh.buttons.primary.borderColor };
        draft.buttons.secondary = { ...draft.buttons.secondary, color: fresh.buttons.secondary.color, borderColor: fresh.buttons.secondary.borderColor };
      }
    });
    setApplied(true);
  };

  const base = config.responsive.base;
  const darkText = (contrastRatio(config.typography.headingColor, "#000000") ?? 0) < (contrastRatio(config.typography.headingColor, "#ffffff") ?? 0);
  const textTone: "light" | "dark" = darkText ? "dark" : "light";
  const overlayStrength = !darkText && (config.overlay.preset === "light" || config.overlay.preset === "balanced" || config.overlay.preset === "strong") ? config.overlay.preset : null;
  const problems = publishProblems(config);
  const lowRes = Boolean(photo && photo.width > 0 && photo.width < 1200);
  const missingAlt = Boolean(photo) && !config.background.altText.trim();

  const goNext = () => setStep((value) => Math.min(STEPS.length - 1, value + 1));
  const goBack = () => setStep((value) => Math.max(0, value - 1));

  return (
    <div className="space-y-4 px-4 py-4">
      <ol className="flex items-center gap-1" aria-label="Steps">
        {STEPS.map((label, index) => (
          <li key={label} className="flex-1">
            <button
              type="button"
              onClick={() => setStep(index)}
              aria-current={index === step ? "step" : undefined}
              className={`w-full rounded px-1 py-1 text-center text-[10px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                index === step ? "bg-emerald-500 text-zinc-950" : index < step ? "bg-emerald-500/20 text-emerald-200" : "bg-zinc-800 text-zinc-400"
              }`}
            >
              {index + 1}. {label}
            </button>
          </li>
        ))}
      </ol>

      {step === 0 ? (
        <section className="space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-strong">What kind of campaign is this?</h3>
            <p className="mt-0.5 text-[11px] leading-4 text-zinc-500">Pick a look. It restyles the hero only — your words and photo stay. You can change it any time.</p>
          </div>
          <StyleGallery config={config} onPick={onPickStyle} />
        </section>
      ) : null}

      {step === 1 ? (
        <section className="space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-strong">Add your campaign photo</h3>
            <p className="mt-0.5 text-[11px] leading-4 text-zinc-500">One photo is enough — phones and tablets use it too. A wide photo around 1920px works best.</p>
          </div>
          <ImagePicker
            label="Campaign photo"
            value={photo}
            onChange={(image) =>
              update((draft) => {
                draft.background.images.desktop = image;
              })
            }
            onBusyChange={onUploadBusy}
            recommendedWidth={1600}
          />
          <ImagePicker
            label="Phone photo (recommended)"
            value={config.background.images.mobile}
            onChange={(image) =>
              update((draft) => {
                draft.background.images.mobile = image;
              })
            }
            onBusyChange={onUploadBusy}
            optional
            fallbackName="main photo"
            recommendedWidth={900}
            helper="Most of your customers are on phones. A tall photo (for example 900 × 1200) makes the hero feel made for mobile."
          />
          {lowRes ? <Notice tone="warn">This photo is only {photo?.width}px wide. It may look soft on large screens; a photo 1600px or wider is safest.</Notice> : null}
          {analyzing ? (
            <p className="flex items-center gap-1.5 text-[11px] text-zinc-400">
              <Loader2 className="h-3 w-3 animate-spin" /> Looking for the best spot for your text…
            </p>
          ) : null}
          {suggestion ? (
            <div className="space-y-2 rounded-md border border-emerald-500/30 bg-emerald-500/5 p-3">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
                <Sparkles className="h-3.5 w-3.5" /> Suggestion
              </p>
              <p className="text-[11px] leading-4 text-zinc-300">
                Text looks best at <strong>{positionLabels[suggestion.position].toLowerCase()}</strong> in {suggestion.textTone === "light" ? "white" : "dark"} type
                {suggestion.confidence < 0.5 ? ", with a stronger tint behind it because this photo is busy" : ""}. This is an estimate from the picture, so check the preview.
              </p>
              <button type="button" onClick={applySuggestion} disabled={applied} className={buttonClass}>
                {applied ? "Applied" : "Use this suggestion"}
              </button>
            </div>
          ) : null}
          <Field label="Describe the photo" path="background.altText" help="Read aloud for people using screen readers, and helps search engines.">
            <TextInput value={config.background.altText} onChange={(value) => set("background.altText", value)} maxLength={200} placeholder="A model wearing a linen summer dress" />
          </Field>
        </section>
      ) : null}

      {step === 2 ? (
        <section className="space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-strong">What do you want to tell customers?</h3>
            <p className="mt-0.5 text-[11px] leading-4 text-zinc-500">Short and clear works best. Fonts and sizes are already chosen for you.</p>
          </div>
          <Field label="Small label (optional)" path="content.eyebrow">
            <TextInput value={config.content.eyebrow} onChange={(value) => set("content.eyebrow", value)} maxLength={60} placeholder="New collection" />
          </Field>
          <Field label="Main heading" path="content.heading" help={config.content.heading.trim().length > 60 ? "Shorter headlines read faster, especially on a phone." : undefined}>
            <TextArea id="guided-heading" value={config.content.heading} onChange={(value) => set("content.heading", value)} rows={2} maxLength={140} placeholder="Discover your new style" />
          </Field>
          <Field label="A line of supporting text (optional)" path="content.description">
            <TextArea id="guided-description" value={config.content.description} onChange={(value) => set("content.description", value)} rows={3} maxLength={400} placeholder="Timeless pieces for everyday elegance." />
          </Field>
          <Field label="Button text" path="buttons.primary.label">
            <TextInput value={config.buttons.primary.label} onChange={(value) => set("buttons.primary.label", value)} maxLength={40} placeholder="Shop now" />
          </Field>
          <Field label="Where the button goes">
            <LinkPicker link={config.buttons.primary.link} required onChange={(link) => set("buttons.primary.link", link)} />
          </Field>
        </section>
      ) : null}

      {step === 3 ? (
        <section className="space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-strong">See how it looks</h3>
            <p className="mt-0.5 text-[11px] leading-4 text-zinc-500">Use the Desktop / Tablet / Mobile buttons above the preview. Then fine-tune two things:</p>
          </div>
          <Field label="Where the text sits">
            <SelectInput
              value={base.contentPosition}
              options={heroPositions.map((value) => ({ value, label: positionLabels[value] }))}
              onChange={(value) =>
                update((draft) => {
                  draft.responsive.base.contentPosition = value;
                  draft.responsive.base.textAlign = alignForPosition(value);
                })
              }
            />
          </Field>
          <Field label="Tint behind the text" help="A stronger tint makes text easier to read on a busy photo.">
            <Segmented
              label="Tint strength"
              value={(overlayStrength ?? "balanced") as "light" | "balanced" | "strong"}
              options={[...strengthOptions]}
              onChange={(value) =>
                update((draft) => {
                  draft.overlay = overlayForText(textTone, value);
                })
              }
            />
          </Field>
          <p className="text-[11px] leading-4 text-zinc-500">Want more control — fonts, spacing, sale badge, countdown? Open Advanced mode any time; everything you set here comes with you.</p>
        </section>
      ) : null}

      {step === 4 ? (
        <section className="space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-strong">Ready when you are</h3>
            <p className="mt-0.5 text-[11px] leading-4 text-zinc-500">Saving keeps this as a draft. Publishing puts it on your live website.</p>
          </div>
          {problems.length ? (
            <div className="space-y-1">
              {problems.map((problem) => (
                <Notice key={problem} tone="error">
                  {problem}
                </Notice>
              ))}
            </div>
          ) : (
            <p className="flex items-center gap-1.5 text-xs text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" /> Everything needed to publish is in place.
            </p>
          )}
          {missingAlt ? (
            <p className="flex items-start gap-1.5 text-[11px] text-amber-300">
              <TriangleAlert className="mt-0.5 h-3 w-3 shrink-0" /> The photo has no description. Add one in step 2 for accessibility.
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <button type="button" className={buttonClass} onClick={onSaveDraft} disabled={saving || publishing || !canSave}>
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />} Save draft
            </button>
            <button
              type="button"
              onClick={onPublish}
              disabled={saving || publishing}
              className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-emerald-500 px-3.5 text-xs font-bold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {publishing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Rocket className="h-3.5 w-3.5" />} Publish
            </button>
            <button type="button" className={buttonClass} onClick={onOpenAdvanced}>
              Open Advanced mode
            </button>
          </div>
        </section>
      ) : null}

      <div className="flex items-center justify-between border-t border-zinc-800 pt-3">
        <button type="button" className={buttonClass} onClick={goBack} disabled={step === 0}>
          <ArrowLeft className="h-3.5 w-3.5" /> Back
        </button>
        {step < STEPS.length - 1 ? (
          <button type="button" className={buttonClass} onClick={goNext}>
            Next <ArrowRight className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>
    </div>
  );
}
