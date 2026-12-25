"use client";

import { configFromLegacySlider, normalizeSliderConfig, sliderAdvisories, sliderPublishProblems, type LegacySliderFields, type SliderConfig } from "@shoppilot/shared";
import { ArrowLeft } from "lucide-react";
import { useMemo, useState } from "react";
import { BuilderLoadError, BuilderLoading, BuilderToolbar, ConflictBanner, ProblemsBanner, PublishDialog } from "../../../../../hero-kit/BuilderChrome";
import { Notice, Segmented, buttonClass } from "../../../../../hero-kit/controls";
import { useDraftWorkflow, useLoadedState } from "../../../../../hero-kit/useDraftWorkflow";
import { storefrontUrl } from "../../../../../../lib/storefront";
import { CurrentWebsitePreview } from "../split/SplitPreview";
import { discardSliderDraft, fetchSlider, fetchSliderHistory, publishSlider, restoreSliderVersion, saveSliderDraft, type SliderState } from "./api";
import { AdvancedGroup, MotionGroup, ShapeGroup, SlidesGroup } from "./SliderPanels";
import { SliderGuided } from "./SliderGuided";
import { SliderPreview } from "./SliderPreview";
import { SliderEditorProvider, useSliderEditor } from "./useSliderEditor";
import { ask } from "../../../../../../components/AskWindow";
import { leaveQuestion } from "../../../../../../lib/useLeaveWarning";

type Props = {
  /** The classic flat hero fields, used once to start a slider that has never been edited in this editor. */
  legacyHero: LegacySliderFields;
  onDirtyChange?: (dirty: boolean) => void;
  onPublished?: () => void;
  onExit?: () => void;
};

export function SliderBuilder(props: Props) {
  const { state, error, attempt, retry } = useLoadedState(fetchSlider);
  if (error) return <BuilderLoadError message={error} onRetry={retry} />;
  if (!state) return <BuilderLoading />;
  return <BuilderEditor key={`${attempt}-${state.revision}-${state.draftSavedAt ?? "new"}`} initialState={state} {...props} />;
}

function BuilderEditor({ initialState, legacyHero, onDirtyChange, onPublished, onExit }: Props & { initialState: SliderState }) {
  const seeded = !initialState.draft && !initialState.published;
  const startingConfig = (state: { draft: SliderConfig | null; published: SliderConfig | null }) =>
    state.draft ?? state.published ? normalizeSliderConfig(state.draft ?? state.published) : configFromLegacySlider(legacyHero);

  const initial = useMemo(() => startingConfig(initialState), []);
  const editor = useSliderEditor(initial);
  const { config, device, isDirty } = editor;
  const [mode, setMode] = useState<"guided" | "advanced">(() => (initial.slides.some((slide) => slide.images.desktop) ? "advanced" : "guided"));
  const [selected, setSelected] = useState(initial.slides[0]?.id ?? "");
  const [uploading, setUploading] = useState(false);
  const [compare, setCompare] = useState<"new" | "current">("new");

  const workflow = useDraftWorkflow<SliderConfig, SliderState>({
    initialState,
    api: { saveDraft: saveSliderDraft, publish: publishSlider, discardDraft: discardSliderDraft, restoreVersion: restoreSliderVersion },
    editor,
    configFor: startingConfig,
    problemsFor: sliderPublishProblems,
    uploading,
    discardWithoutPublished: true,
    onDirtyChange,
    onPublished,
    onDiscarded: (state) => {
      if (!state.draft && !state.published) onExit?.();
    }
  });
  const { server } = workflow;

  const leave = async () => {
    if (isDirty && !(await ask(leaveQuestion))) return;
    onExit?.();
  };

  return (
    <SliderEditorProvider value={editor}>
      <div className="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950 shadow-xl">
        <BuilderToolbar
          title="Banner Slider"
          subtitle={seeded ? "Started from your current slides" : "Hero layout"}
          device={device}
          onDeviceChange={editor.setDevice}
          history={editor}
          workflow={workflow}
          isDirty={isDirty}
          uploading={uploading}
          websiteUrl={storefrontUrl()}
          versions={{
            fetch: fetchSliderHistory as never,
            describe: ((raw: SliderConfig) => {
              const parsed = normalizeSliderConfig(raw);
              return { title: `${parsed.slides.length} slides`, photo: parsed.slides[0]?.images.desktop?.url };
            }) as never
          }}
          discardFallbackHint="Back to the classic slider editor"
          leading={
            seeded && onExit ? (
              <button type="button" className={buttonClass} onClick={leave}>
                <ArrowLeft className="h-3.5 w-3.5" /> Classic editor
              </button>
            ) : null
          }
        />

        {workflow.conflict ? <ConflictBanner /> : null}
        {workflow.problems.length ? <ProblemsBanner problems={workflow.problems} /> : null}

        <div className="grid min-w-0 lg:grid-cols-[minmax(340px,400px)_minmax(0,1fr)]">
          <aside aria-label="Hero settings" className="order-2 border-t border-zinc-800 lg:order-1 lg:max-h-[calc(100vh-190px)] lg:overflow-y-auto lg:border-r lg:border-t-0">
            <div className="flex items-center gap-1 border-b border-zinc-800 px-4 py-2.5" role="group" aria-label="Editing mode">
              {(["guided", "advanced"] as const).map((value) => (
                <button key={value} type="button" onClick={() => setMode(value)} aria-pressed={mode === value} className={`rounded px-2.5 py-1 text-[11px] font-semibold ${mode === value ? "bg-emerald-500 text-zinc-950" : "bg-zinc-800 text-zinc-300"}`}>
                  {value === "guided" ? "Guided" : "Advanced"}
                </button>
              ))}
            </div>
            {mode === "guided" ? (
              <SliderGuided
                onUploadBusy={setUploading}
                onSaveDraft={() => void workflow.saveDraft()}
                onPublish={workflow.requestPublish}
                onOpenAdvanced={() => setMode("advanced")}
                saving={workflow.busy === "saving"}
                publishing={workflow.busy === "publishing"}
                canSave={isDirty}
                selected={selected}
                onSelect={setSelected}
              />
            ) : (
              <>
                <SlidesGroup onBusyChange={setUploading} selected={selected} onSelect={setSelected} />
                <MotionGroup />
                <ShapeGroup />
                <AdvancedGroup />
              </>
            )}
          </aside>

          <section aria-label="Live preview" className="order-1 min-w-0 bg-zinc-950 p-4 lg:order-2 lg:p-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-zinc-400">
                Previewing <strong className="font-semibold text-zinc-200">{device === "desktop" ? "Desktop" : device === "tablet" ? "Tablet" : "Mobile"}</strong> — it plays like the real thing
              </p>
              {seeded ? (
                <div className="w-64">
                  <Segmented
                    label="What to preview"
                    value={compare}
                    onChange={setCompare}
                    options={[
                      { value: "new", label: "New slider", title: "Your new Banner Slider, as you are editing it" },
                      { value: "current", label: "Current website", title: "Your website as visitors see it right now" }
                    ]}
                  />
                </div>
              ) : null}
            </div>

            {compare === "current" && seeded ? <CurrentWebsitePreview device={device} /> : <SliderPreview config={config} device={device} />}

            <div className="mt-3 space-y-2">
              {seeded && compare === "new" ? (
                <Notice tone="info">
                  Started from your current slides. Your website keeps showing the current slider until you press <strong>Publish</strong>.
                </Notice>
              ) : null}
              {!server.isLive && server.published ? <Notice tone="warn">Your published Banner Slider isn't showing right now because a different hero layout is live. Publish to switch back to it.</Notice> : null}
            </div>
            <p className="mt-3 text-[11px] text-zinc-500">
              This preview is your draft. Nothing here reaches your website until you press <strong className="text-zinc-300">Publish</strong>.
            </p>
          </section>
        </div>
      </div>

      {workflow.confirmPublish ? <PublishDialog replacing={server.isLive} notes={sliderAdvisories(config).map((note) => note.message)} onCancel={() => workflow.setConfirmPublish(false)} onConfirm={() => void workflow.publish()} /> : null}
    </SliderEditorProvider>
  );
}
