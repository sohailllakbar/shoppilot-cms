"use client";

import { bannerAdvisories, bannerPublishProblems, bannerRecommendedSize, type HeroImage } from "@shoppilot/shared";
import { ArrowLeft, ArrowRight, CheckCircle2, Loader2, Rocket, Save, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { Notice, TextInput, buttonClass } from "../../../../../hero-kit/controls";
import { ImagePicker } from "../../../../../hero-kit/ImagePicker";
import { LinkPicker } from "../../../../../hero-kit/LinkPicker";
import { Field } from "./BannerPanels";
import { useBanner } from "./useBannerEditor";

const STEPS = ["Banner", "Phone", "Link", "Publish"] as const;

type Props = {
  onUploadBusy: (busy: boolean) => void;
  onSaveDraft: () => void;
  onPublish: () => void;
  onOpenAdvanced: () => void;
  saving: boolean;
  publishing: boolean;
  canSave: boolean;
};

/**
 * Guided Mode for the Full Banner: four plain steps over the same configuration
 * the Advanced panels edit. It writes only what it owns (the images, the link
 * and the description), so nothing Advanced set is reset.
 */
export function BannerGuided({ onUploadBusy, onSaveDraft, onPublish, onOpenAdvanced, saving, publishing, canSave }: Props) {
  const { config, update, set } = useBanner();
  const [step, setStep] = useState(0);
  const problems = bannerPublishProblems(config);
  const notes = bannerAdvisories(config);
  const setImage = (slot: "desktop" | "mobile") => (image: HeroImage | null) => update((draft) => void (draft.images[slot] = image));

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
            <h3 className="text-sm font-semibold text-strong">Add your banner</h3>
            <p className="mt-0.5 text-[11px] leading-4 text-zinc-500">
              Upload the finished design from Canva or Figma. About {bannerRecommendedSize.desktop.width} × {bannerRecommendedSize.desktop.height}px works best. It is shown whole, never cropped.
            </p>
          </div>
          <ImagePicker label="Banner image" value={config.images.desktop} onChange={setImage("desktop")} onBusyChange={onUploadBusy} recommendedWidth={1400} />
          {config.images.desktop && config.images.desktop.width > 0 && config.images.desktop.width < 1400 ? (
            <Notice tone="warn">This banner is only {config.images.desktop.width}px wide. It may look soft on large screens; around 1920px is safest.</Notice>
          ) : null}
        </section>
      ) : null}

      {step === 1 ? (
        <section className="space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-strong">Add a phone version (recommended)</h3>
            <p className="mt-0.5 text-[11px] leading-4 text-zinc-500">A wide banner is small on a phone. A tall version ({bannerRecommendedSize.mobile.width} × {bannerRecommendedSize.mobile.height}px) keeps its words easy to read. Skip this to show the desktop banner.</p>
          </div>
          <ImagePicker label="Phone banner" value={config.images.mobile} onChange={setImage("mobile")} onBusyChange={onUploadBusy} optional fallbackName="desktop banner" recommendedWidth={700} />
          <p className="text-[11px] leading-4 text-zinc-500">Switch the preview to “Mobile” above to see it.</p>
        </section>
      ) : null}

      {step === 2 ? (
        <section className="space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-strong">Where should it go?</h3>
            <p className="mt-0.5 text-[11px] leading-4 text-zinc-500">The whole banner becomes a link. Leave it empty to show a plain picture.</p>
          </div>
          <Field label="Where the banner goes (optional)">
            <LinkPicker link={config.link} onChange={(link) => update((draft) => void (draft.link = link))} />
          </Field>
          <Field label="Describe the banner" help="Say what it shows, including the words written on it. Read aloud for people using screen readers, and helps search engines.">
            <TextInput value={config.altText} onChange={(value) => set("altText", value)} maxLength={300} placeholder="Winter sale: up to 40% off all coats" />
          </Field>
          <p className="text-[11px] leading-4 text-zinc-500">Want to set the shape, rounded corners or a schedule? Open Advanced mode any time; everything you set here comes with you.</p>
        </section>
      ) : null}

      {step === 3 ? (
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
