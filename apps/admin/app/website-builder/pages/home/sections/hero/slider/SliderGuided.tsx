"use client";

import { sliderAdvisories, sliderPublishProblems, sliderTransitionLabels, sliderTransitions } from "@shoppilot/shared";
import { ArrowLeft, ArrowRight, CheckCircle2, Loader2, Rocket, Save, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { Notice, Segmented, buttonClass } from "../../../../../hero-kit/controls";
import { MotionGroup, SlidesGroup } from "./SliderPanels";
import { useSlider } from "./useSliderEditor";

const STEPS = ["Slides", "Motion", "Publish"] as const;

type Props = {
  onUploadBusy: (busy: boolean) => void;
  onSaveDraft: () => void;
  onPublish: () => void;
  onOpenAdvanced: () => void;
  saving: boolean;
  publishing: boolean;
  canSave: boolean;
  selected: string;
  onSelect: (id: string) => void;
};

/** Guided Mode for the slider: add the slides, pick the motion, publish. */
export function SliderGuided({ onUploadBusy, onSaveDraft, onPublish, onOpenAdvanced, saving, publishing, canSave, selected, onSelect }: Props) {
  const { config, set } = useSlider();
  const [step, setStep] = useState(0);
  const problems = sliderPublishProblems(config);
  const notes = sliderAdvisories(config);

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
            <h3 className="text-sm font-semibold text-strong">Add your banners</h3>
            <p className="mt-0.5 text-[11px] leading-4 text-zinc-500">Each slide is a finished banner from Canva or Figma. Two to four slides works best. Tap a slide to add its pictures and link.</p>
          </div>
          <SlidesGroup onBusyChange={onUploadBusy} selected={selected} onSelect={onSelect} />
        </section>
      ) : null}

      {step === 1 ? (
        <section className="space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-strong">Choose how it moves</h3>
            <p className="mt-0.5 text-[11px] leading-4 text-zinc-500">Watch the preview — it plays your choice.</p>
          </div>
          <Segmented
            label="Animation"
            value={config.transition}
            onChange={(value) => set("transition", value)}
            options={sliderTransitions.map((value) => ({ value, label: value === "slide" ? "Slide" : value === "fade" ? "Fade" : "Zoom", title: sliderTransitionLabels[value] }))}
          />
          <MotionGroup />
        </section>
      ) : null}

      {step === 2 ? (
        <section className="space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-strong">Ready when you are</h3>
            <p className="mt-0.5 text-[11px] leading-4 text-zinc-500">Saving keeps this as a draft. Publishing puts it on your live website.</p>
          </div>
          {problems.length ? (
            <div className="space-y-1">{problems.map((problem) => <Notice key={problem} tone="error">{problem}</Notice>)}</div>
          ) : (
            <p className="flex items-center gap-1.5 text-xs text-emerald-300"><CheckCircle2 className="h-3.5 w-3.5" /> Everything needed to publish is in place.</p>
          )}
          {notes.map((note) => (
            <p key={note.id} className="flex items-start gap-1.5 text-[11px] text-amber-300"><TriangleAlert className="mt-0.5 h-3 w-3 shrink-0" /> {note.message}</p>
          ))}
          <div className="flex flex-wrap gap-2">
            <button type="button" className={buttonClass} onClick={onSaveDraft} disabled={saving || publishing || !canSave}>
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />} Save draft
            </button>
            <button type="button" onClick={onPublish} disabled={saving || publishing} className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-emerald-500 px-3.5 text-xs font-bold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50">
              {publishing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Rocket className="h-3.5 w-3.5" />} Publish
            </button>
            <button type="button" className={buttonClass} onClick={onOpenAdvanced}>Open Advanced mode</button>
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
