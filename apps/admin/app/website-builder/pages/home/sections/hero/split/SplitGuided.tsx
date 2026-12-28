"use client";

import { photoPanels, photoSide, splitAdvisories, splitPublishProblems, wordsPanels, type SplitPhotoPanel, type SplitWordsPanel } from "@shoppilot/shared";
import { ArrowLeft, ArrowRight, CheckCircle2, Loader2, Rocket, Save, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { Notice, Segmented, TextArea, TextInput, buttonClass } from "../../../../../hero-kit/controls";
import { ImagePicker } from "../../../../../hero-kit/ImagePicker";
import { LinkPicker } from "../../../../../hero-kit/LinkPicker";
import { Field, useSplit } from "./fields";
import { SplitStyleGallery } from "./SplitStyleGallery";

const STEPS = ["Design", "Photo", "Words", "Preview", "Publish"] as const;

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
 * Guided Mode for the Split: five plain steps over the *same* configuration the
 * advanced panels edit. It writes only what it owns (style on request, the
 * first photo, the first words panel, which side the photo is on), so nothing
 * Advanced set is ever reset and switching back and forth loses nothing.
 */
export function SplitGuided({ onPickStyle, onUploadBusy, onSaveDraft, onPublish, onOpenAdvanced, saving, publishing, canSave }: Props) {
  const editor = useSplit();
  const { config, update, swapSides } = editor;
  const [step, setStep] = useState(0);

  const photo = photoPanels(config)[0] as SplitPhotoPanel | undefined;
  const words = wordsPanels(config)[0] as SplitWordsPanel | undefined;
  const side = photoSide(config);
  const canSwap = config.panels.length === 2 && photoPanels(config).length === 1 && wordsPanels(config).length === 1;
  const problems = splitPublishProblems(config);
  const notes = splitAdvisories(config);
  const lowRes = Boolean(photo?.images.desktop && photo.images.desktop.width > 0 && photo.images.desktop.width < 1000);

  const setWords = (change: (panel: SplitWordsPanel) => void, key: string) =>
    update((draft) => {
      const panel = wordsPanels(draft)[0];
      if (panel) change(panel);
    }, `guided.${key}`);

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
            <p className="mt-0.5 text-[11px] leading-4 text-zinc-500">Pick a look. It restyles the hero only: your words and photo stay. You can change it any time.</p>
          </div>
          <SplitStyleGallery config={config} onPick={onPickStyle} />
        </section>
      ) : null}

      {step === 1 && photo ? (
        <section className="space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-strong">Add your campaign photo</h3>
            <p className="mt-0.5 text-[11px] leading-4 text-zinc-500">A tall or square photo around 1200px works best next to text. Phones use it too.</p>
          </div>
          <ImagePicker
            label="Campaign photo"
            value={photo.images.desktop}
            onChange={(image) =>
              update((draft) => {
                const target = photoPanels(draft)[0];
                if (target) target.images.desktop = image;
              })
            }
            onBusyChange={onUploadBusy}
            recommendedWidth={1200}
          />
          <ImagePicker
            label="Phone photo (recommended)"
            value={photo.images.mobile}
            onChange={(image) =>
              update((draft) => {
                const target = photoPanels(draft)[0];
                if (target) target.images.mobile = image;
              })
            }
            onBusyChange={onUploadBusy}
            optional
            fallbackName="main photo"
            recommendedWidth={900}
            helper="Most of your customers are on phones. A tall photo (for example 900 × 1200) makes the hero feel made for mobile."
          />
          {lowRes ? <Notice tone="warn">This photo is only {photo.images.desktop?.width}px wide. It may look soft on large screens; 1200px or wider is safest.</Notice> : null}
          <Field label="Describe the photo" help="Read aloud for people using screen readers, and helps search engines.">
            <TextInput
              value={photo.altText}
              onChange={(value) =>
                update((draft) => {
                  const target = photoPanels(draft)[0];
                  if (target) target.altText = value;
                }, "guided.alt")
              }
              maxLength={200}
              placeholder="A model wearing a linen summer dress"
            />
          </Field>
        </section>
      ) : null}

      {step === 2 && words ? (
        <section className="space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-strong">What do you want to tell customers?</h3>
            <p className="mt-0.5 text-[11px] leading-4 text-zinc-500">Short and clear works best. Fonts and sizes are already chosen for you.</p>
          </div>
          <Field label="Small label (optional)">
            <TextInput value={words.content.eyebrow} onChange={(value) => setWords((panel) => (panel.content.eyebrow = value), "eyebrow")} maxLength={60} placeholder="New collection" />
          </Field>
          <Field label="Main heading" help={words.content.heading.trim().length > 60 ? "Shorter headlines read faster, especially on a phone." : undefined}>
            <TextArea id="split-guided-heading" value={words.content.heading} onChange={(value) => setWords((panel) => (panel.content.heading = value), "heading")} rows={2} maxLength={140} placeholder="Discover your new style" />
          </Field>
          <Field label="A line of supporting text (optional)">
            <TextArea id="split-guided-description" value={words.content.description} onChange={(value) => setWords((panel) => (panel.content.description = value), "description")} rows={3} maxLength={400} placeholder="Timeless pieces for everyday elegance." />
          </Field>
          <Field label="Button text">
            <TextInput value={words.buttons.primary.label} onChange={(value) => setWords((panel) => (panel.buttons.primary.label = value), "button")} maxLength={40} placeholder="Shop now" />
          </Field>
          <Field label="Where the button goes">
            <LinkPicker link={words.buttons.primary.link} required onChange={(link) => setWords((panel) => (panel.buttons.primary.link = link), "link")} />
          </Field>
        </section>
      ) : null}

      {step === 3 ? (
        <section className="space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-strong">See how it looks</h3>
            <p className="mt-0.5 text-[11px] leading-4 text-zinc-500">Use the Desktop / Tablet / Mobile buttons above the preview. Then choose one thing:</p>
          </div>
          {canSwap && side ? (
            <Field label="Which side is the photo on?">
              <Segmented
                label="Photo side"
                value={side}
                onChange={(next) => next !== side && swapSides()}
                options={[
                  { value: "left", label: "Left" },
                  { value: "right", label: "Right" }
                ]}
              />
            </Field>
          ) : null}
          <p className="text-[11px] leading-4 text-zinc-500">Want more control (fonts, spacing, sale badge, countdown)? Open Advanced mode any time; everything you set here comes with you.</p>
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
          {notes.map((note) => (
            <p key={note.id} className="flex items-start gap-1.5 text-[11px] text-amber-300">
              <TriangleAlert className="mt-0.5 h-3 w-3 shrink-0" /> {note.message}
            </p>
          ))}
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
        <button type="button" className={buttonClass} onClick={() => setStep((value) => Math.max(0, value - 1))} disabled={step === 0}>
          <ArrowLeft className="h-3.5 w-3.5" /> Back
        </button>
        {step < STEPS.length - 1 ? (
          <button type="button" className={buttonClass} onClick={() => setStep((value) => Math.min(STEPS.length - 1, value + 1))}>
            Next <ArrowRight className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>
    </div>
  );
}
