"use client";

import {
  configFromLegacySplit,
  normalizeSplitConfig,
  photoPanels,
  splitAdvisories,
  splitPublishProblems,
  splitStylePresets,
  wordsPanels,
  type LegacySplitFields,
  type SplitConfig
} from "@shoppilot/shared";
import { ArrowLeft } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { BuilderLoadError, BuilderLoading, BuilderToolbar, ConflictBanner, ProblemsBanner, PublishDialog } from "../../../../../hero-kit/BuilderChrome";
import { Notice, Segmented, buttonClass } from "../../../../../hero-kit/controls";
import { measureImage } from "../../../../../hero-kit/upload";
import { useDraftWorkflow, useLoadedState } from "../../../../../hero-kit/useDraftWorkflow";
import { storefrontUrl } from "../../../../../../lib/storefront";
import { AdvancedGroup } from "./AdvancedGroup";
import { ButtonsGroup } from "./ButtonsGroup";
import { LayoutGroup } from "./LayoutGroup";
import { LookGroup } from "./LookGroup";
import { PhotoGroup } from "./PhotoGroup";
import { CurrentWebsitePreview, SplitPreview } from "./SplitPreview";
import { WordsGroup } from "./WordsGroup";
import { discardSplitDraft, fetchSplit, fetchSplitHistory, publishSplit, restoreSplitVersion, saveSplitDraft, type SplitState } from "./api";
import { SplitEditorProvider } from "./fields";
import { SplitGuided } from "./SplitGuided";
import { SplitStyleGallery } from "./SplitStyleGallery";
import { useSplitEditor } from "./useSplitEditor";
import { ask } from "../../../../../../components/AskWindow";
import { leaveQuestion } from "../../../../../../lib/useLeaveWarning";

type Props = {
  /** The classic flat hero fields, used once to start a Split that has never been edited in this editor. */
  legacyHero: LegacySplitFields & { badgeText?: string };
  /** Lets the page warn before the merchant switches layouts with unsaved work. */
  onDirtyChange?: (dirty: boolean) => void;
  /** Called after a publish so the page can refresh what it knows about the live hero. */
  onPublished?: () => void;
  /** Steps back to the classic Split editor. Offered only while nothing has been saved in this editor yet. */
  onExit?: () => void;
};

type PhotoSize = { width: number; height: number };

/** Waits for an image's size, but never longer than a few seconds — a slow photo must not block the editor. */
const measureQuickly = (url: string) =>
  Promise.race([measureImage(url), new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 4000))]).catch(() => null);

/** Loads the Split from the API, then hands a fully-formed config to the editor. */
export function SplitBuilder(props: Props) {
  const { state, error, attempt, retry } = useLoadedState(fetchSplit);
  // The old Split never stored its photo's size. When the editor starts from it,
  // the size is read once here so "Match photo" and the low-resolution warning
  // work from the first moment. `undefined` = still measuring.
  const [legacyPhotoSize, setLegacyPhotoSize] = useState<PhotoSize | null | undefined>(undefined);

  useEffect(() => {
    if (!state) return;
    const url = (props.legacyHero.sideImage || props.legacyHero.desktopImage || "").trim();
    if (state.draft || state.published || !url) {
      setLegacyPhotoSize(null);
      return;
    }
    let cancelled = false;
    void measureQuickly(url).then((size) => !cancelled && setLegacyPhotoSize(size));
    return () => {
      cancelled = true;
    };
    // Only the loaded state decides whether (and what) to measure.
  }, [state]);

  if (error) return <BuilderLoadError message={error} onRetry={retry} />;
  if (!state || legacyPhotoSize === undefined) return <BuilderLoading />;

  // `key` makes a reload (after "Reload latest") start the editor from scratch.
  return (
    <BuilderEditor key={`${attempt}-${state.revision}-${state.draftSavedAt ?? "new"}`} initialState={state} legacyPhotoSize={legacyPhotoSize} {...props} />
  );
}

function BuilderEditor({ initialState, legacyHero, legacyPhotoSize, onDirtyChange, onPublished, onExit }: Props & { initialState: SplitState; legacyPhotoSize: PhotoSize | null }) {
  // Nothing saved yet: the editor starts from the classic fields, and the live
  // website keeps showing the classic Split until the merchant publishes.
  const seeded = !initialState.draft && !initialState.published;
  const startingConfig = (state: { draft: SplitConfig | null; published: SplitConfig | null }) => {
    if (state.draft ?? state.published) return normalizeSplitConfig(state.draft ?? state.published);
    const fromClassic = configFromLegacySplit(legacyHero);
    const photo = fromClassic.panels.find((panel) => panel.kind === "photo");
    if (photo?.kind === "photo" && photo.images.desktop && legacyPhotoSize) {
      photo.images.desktop = { ...photo.images.desktop, ...legacyPhotoSize };
    }
    return normalizeSplitConfig(fromClassic);
  };

  // The editor is keyed on the loaded state, so this only ever runs once per load.
  const initial = useMemo(() => startingConfig(initialState), []);
  const editor = useSplitEditor(initial);
  const { config, device, isDirty } = editor;
  const [galleryOpen, setGalleryOpen] = useState(true);
  // Guided is the way in for a split with no photo yet; everyone else lands in Advanced.
  const [mode, setMode] = useState<"guided" | "advanced">(() => (photoPanels(initial).some((panel) => !panel.images.desktop) ? "guided" : "advanced"));

  const [uploading, setUploading] = useState(false);
  const [compare, setCompare] = useState<"new" | "current">("new");

  const workflow = useDraftWorkflow<SplitConfig, SplitState>({
    initialState,
    api: { saveDraft: saveSplitDraft, publish: publishSplit, discardDraft: discardSplitDraft, restoreVersion: restoreSplitVersion },
    editor,
    configFor: startingConfig,
    problemsFor: splitPublishProblems,
    uploading,
    // With nothing published, discarding the draft means going back to the classic editor.
    discardWithoutPublished: true,
    onDirtyChange,
    onPublished,
    // Nothing left saved or published: the merchant is back to the classic Split.
    onDiscarded: (state) => {
      if (!state.draft && !state.published) onExit?.();
    }
  });
  const { server } = workflow;

  const photos = photoPanels(config);
  const texts = wordsPanels(config);

  const leave = async () => {
    if (isDirty && !(await ask(leaveQuestion))) return;
    onExit?.();
  };

  const droppedBadge = seeded && legacyHero.badgeText?.trim();

  return (
    <SplitEditorProvider value={editor}>
      <div className="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950 shadow-xl">
        <BuilderToolbar
          title="Split"
          subtitle={seeded ? "Started from your current Split" : "Hero layout"}
          device={device}
          onDeviceChange={editor.setDevice}
          history={editor}
          workflow={workflow}
          isDirty={isDirty}
          uploading={uploading}
          websiteUrl={storefrontUrl()}
          versions={{
            fetch: fetchSplitHistory as never,
            describe: ((raw: SplitConfig) => {
              const config = normalizeSplitConfig(raw);
              return { title: wordsPanels(config)[0]?.content.heading ?? "", photo: photoPanels(config)[0]?.images.desktop?.url };
            }) as never
          }}
          discardFallbackHint="Back to the classic Split editor"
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
              <button type="button" onClick={() => setMode("guided")} aria-pressed={mode === "guided"} className={`rounded px-2.5 py-1 text-[11px] font-semibold ${mode === "guided" ? "bg-emerald-500 text-zinc-950" : "bg-zinc-800 text-zinc-300"}`}>
                Guided
              </button>
              <button type="button" onClick={() => setMode("advanced")} aria-pressed={mode === "advanced"} className={`rounded px-2.5 py-1 text-[11px] font-semibold ${mode === "advanced" ? "bg-emerald-500 text-zinc-950" : "bg-zinc-800 text-zinc-300"}`}>
                Advanced
              </button>
            </div>
            {mode === "guided" ? (
              <SplitGuided
                onPickStyle={(id) =>
                  editor.update((draft) => {
                    splitStylePresets.find((preset) => preset.id === id)?.apply(draft);
                  })
                }
                onUploadBusy={setUploading}
                onSaveDraft={() => void workflow.saveDraft()}
                onPublish={workflow.requestPublish}
                onOpenAdvanced={() => setMode("advanced")}
                saving={workflow.busy === "saving"}
                publishing={workflow.busy === "publishing"}
                canSave={isDirty}
              />
            ) : (
              <>
            <details className="border-b border-zinc-800 px-4 py-3" open={galleryOpen} onToggle={(event) => setGalleryOpen(event.currentTarget.open)}>
              <summary className="cursor-pointer text-xs font-semibold text-white">Start from a style</summary>
              <p className="mb-2 mt-1 text-[11px] leading-4 text-zinc-400">Each one is shown with your own words and photo. It changes the look only; you can undo it.</p>
              <SplitStyleGallery
                config={config}
                onPick={(id) => {
                  editor.update((draft) => {
                    splitStylePresets.find((preset) => preset.id === id)?.apply(draft);
                  });
                  setGalleryOpen(false);
                }}
              />
            </details>
            {photos.map((panel, index) => (
              <PhotoGroup key={panel.id} panel={panel} number={index + 1} onBusyChange={setUploading} />
            ))}
            {texts.map((panel, index) => (
              <WordsGroup key={panel.id} panel={panel} number={index + 1} />
            ))}
            {texts.map((panel, index) => (
              <ButtonsGroup key={panel.id} panel={panel} number={index + 1} />
            ))}
            <LayoutGroup />
            <LookGroup />
            <AdvancedGroup />
              </>
            )}
          </aside>

          <section aria-label="Live preview" className="order-1 min-w-0 bg-zinc-950 p-4 lg:order-2 lg:p-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-zinc-400">
                Previewing <strong className="font-semibold text-zinc-200">{device === "desktop" ? "Desktop" : device === "tablet" ? "Tablet" : "Mobile"}</strong>
                {device !== "desktop" ? " — changes to size, position and spacing apply to this device only" : " — the starting point for every device"}
              </p>
              {seeded ? (
                <div className="w-64">
                  <Segmented
                    label="What to preview"
                    value={compare}
                    onChange={setCompare}
                    options={[
                      { value: "new", label: "New Split", title: "Your new Split, as you are editing it" },
                      { value: "current", label: "Current website", title: "Your website as visitors see it right now" }
                    ]}
                  />
                </div>
              ) : null}
            </div>

            {compare === "current" && seeded ? <CurrentWebsitePreview device={device} /> : <SplitPreview config={config} device={device} />}

            <div className="mt-3 space-y-2">
              {seeded && compare === "current" ? (
                <Notice tone="info">This is your website exactly as visitors see it now. Switch back to “New Split” to see what it will look like after you publish.</Notice>
              ) : null}
              {seeded && compare === "new" ? (
                <Notice tone="info">
                  Started from your current photo, words, buttons and settings. Your website keeps showing the current Split until you press <strong>Publish</strong>.
                </Notice>
              ) : null}
              {droppedBadge ? <Notice tone="warn">Your badge text (“{droppedBadge}”) isn't part of the new Split yet, so it won't appear once you publish.</Notice> : null}
              {!server.isLive && server.published ? <Notice tone="warn">Your published Split isn't showing right now because a different hero layout is live. Publish to switch back to it.</Notice> : null}
            </div>
            <p className="mt-3 text-[11px] text-zinc-500">
              This preview is your draft. Nothing here reaches your website until you press <strong className="text-zinc-300">Publish</strong>.
            </p>
          </section>
        </div>
      </div>

      {workflow.confirmPublish ? <PublishDialog replacing={server.isLive} notes={workflow.confirmPublish ? splitAdvisories(config).map((note) => note.message) : []} onCancel={() => workflow.setConfirmPublish(false)} onConfirm={() => void workflow.publish()} /> : null}
    </SplitEditorProvider>
  );
}
