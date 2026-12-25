"use client";

import { bannerAdvisories, bannerPublishProblems, configFromLegacyBanner, normalizeBannerConfig, type BannerConfig, type LegacyBannerFields } from "@shoppilot/shared";
import { ArrowLeft } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { BuilderLoadError, BuilderLoading, BuilderToolbar, ConflictBanner, ProblemsBanner, PublishDialog } from "../../../../../hero-kit/BuilderChrome";
import { Notice, Segmented, buttonClass } from "../../../../../hero-kit/controls";
import { measureImage } from "../../../../../hero-kit/upload";
import { useDraftWorkflow, useLoadedState } from "../../../../../hero-kit/useDraftWorkflow";
import { storefrontUrl } from "../../../../../../lib/storefront";
import { CurrentWebsitePreview } from "../split/SplitPreview";
import { BannerGuided } from "./BannerGuided";
import { AdvancedGroup, ClickGroup, ImagesGroup, ShapeGroup } from "./BannerPanels";
import { BannerPreview } from "./BannerPreview";
import { discardBannerDraft, fetchBanner, fetchBannerHistory, publishBanner, restoreBannerVersion, saveBannerDraft, type BannerState } from "./api";
import { BannerEditorProvider, useBannerEditor } from "./useBannerEditor";
import { ask } from "../../../../../../components/AskWindow";
import { leaveQuestion } from "../../../../../../lib/useLeaveWarning";

type Props = {
  /** The classic flat hero fields, used once to start a banner that has never been edited in this editor. */
  legacyHero: LegacyBannerFields;
  onDirtyChange?: (dirty: boolean) => void;
  onPublished?: () => void;
  /** Steps back to the classic editor. Offered only while nothing has been saved in this editor yet. */
  onExit?: () => void;
};

type Size = { width: number; height: number };
type LegacySizes = { desktop: Size | null; mobile: Size | null };

/** Waits for an image's size, but never longer than a few seconds — a slow image must not block the editor. */
const measureQuickly = (url: string) =>
  Promise.race([measureImage(url), new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 4000))]).catch(() => null);

/** Loads the Full Banner from the API, then hands a fully-formed config to the editor. */
export function BannerBuilder(props: Props) {
  const { state, error, attempt, retry } = useLoadedState(fetchBanner);
  // The classic banner stored sizes that may not match the real files (and none for
  // the phone banner's height). When the editor starts from it, the real sizes are
  // read once so the page reserves the right space and the quality notes are true.
  const [sizes, setSizes] = useState<LegacySizes | undefined>(undefined);

  useEffect(() => {
    if (!state) return;
    const desktopUrl = (props.legacyHero.bannerImage ?? "").trim();
    const mobileUrl = (props.legacyHero.mobileBannerImage ?? "").trim();
    if (state.draft || state.published || (!desktopUrl && !mobileUrl)) {
      setSizes({ desktop: null, mobile: null });
      return;
    }
    let cancelled = false;
    void Promise.all([desktopUrl ? measureQuickly(desktopUrl) : null, mobileUrl ? measureQuickly(mobileUrl) : null]).then(
      ([desktop, mobile]) => !cancelled && setSizes({ desktop, mobile })
    );
    return () => {
      cancelled = true;
    };
    // Only the loaded state decides whether (and what) to measure.
  }, [state]);

  if (error) return <BuilderLoadError message={error} onRetry={retry} />;
  if (!state || !sizes) return <BuilderLoading />;
  // `key` makes a reload (after "Reload latest") start the editor from scratch.
  return <BuilderEditor key={`${attempt}-${state.revision}-${state.draftSavedAt ?? "new"}`} initialState={state} sizes={sizes} {...props} />;
}

function BuilderEditor({ initialState, sizes, legacyHero, onDirtyChange, onPublished, onExit }: Props & { initialState: BannerState; sizes: LegacySizes }) {
  // Nothing saved yet: start from the classic fields; the website keeps showing
  // the classic banner until the merchant publishes.
  const seeded = !initialState.draft && !initialState.published;
  const startingConfig = (state: { draft: BannerConfig | null; published: BannerConfig | null }) =>
    state.draft ?? state.published
      ? normalizeBannerConfig(state.draft ?? state.published)
      : configFromLegacyBanner({
          ...legacyHero,
          ...(sizes.desktop ? { desktopImageWidth: sizes.desktop.width, desktopImageHeight: sizes.desktop.height } : {}),
          ...(sizes.mobile ? { mobileImageWidth: sizes.mobile.width, mobileImageHeight: sizes.mobile.height } : {})
        });

  const initial = useMemo(() => startingConfig(initialState), []);
  const editor = useBannerEditor(initial);
  const { config, device, isDirty } = editor;
  // Guided is the way in for a banner with no image yet; everyone else lands in Advanced.
  const [mode, setMode] = useState<"guided" | "advanced">(() => (initial.images.desktop ? "advanced" : "guided"));
  const [uploading, setUploading] = useState(false);
  const [compare, setCompare] = useState<"new" | "current">("new");

  const workflow = useDraftWorkflow<BannerConfig, BannerState>({
    initialState,
    api: { saveDraft: saveBannerDraft, publish: publishBanner, discardDraft: discardBannerDraft, restoreVersion: restoreBannerVersion },
    editor,
    configFor: startingConfig,
    problemsFor: bannerPublishProblems,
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
    <BannerEditorProvider value={editor}>
      <div className="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950 shadow-xl">
        <BuilderToolbar
          title="Full Banner"
          subtitle={seeded ? "Started from your current banner" : "Hero layout"}
          device={device}
          onDeviceChange={editor.setDevice}
          history={editor}
          workflow={workflow}
          isDirty={isDirty}
          uploading={uploading}
          websiteUrl={storefrontUrl()}
          versions={{
            fetch: fetchBannerHistory as never,
            describe: ((raw: BannerConfig) => {
              const parsed = normalizeBannerConfig(raw);
              return { title: parsed.altText, photo: parsed.images.desktop?.url };
            }) as never
          }}
          discardFallbackHint="Back to the classic banner editor"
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
              <BannerGuided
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
                <ImagesGroup onBusyChange={setUploading} />
                <ClickGroup />
                <ShapeGroup />
                <AdvancedGroup />
              </>
            )}
          </aside>

          <section aria-label="Live preview" className="order-1 min-w-0 bg-zinc-950 p-4 lg:order-2 lg:p-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-zinc-400">
                Previewing <strong className="font-semibold text-zinc-200">{device === "desktop" ? "Desktop" : device === "tablet" ? "Tablet" : "Mobile"}</strong>
                {device !== "desktop" ? " — a tablet or phone banner is used when you add one" : " — the starting point for every device"}
              </p>
              {seeded ? (
                <div className="w-64">
                  <Segmented
                    label="What to preview"
                    value={compare}
                    onChange={setCompare}
                    options={[
                      { value: "new", label: "New banner", title: "Your new Full Banner, as you are editing it" },
                      { value: "current", label: "Current website", title: "Your website as visitors see it right now" }
                    ]}
                  />
                </div>
              ) : null}
            </div>

            {compare === "current" && seeded ? <CurrentWebsitePreview device={device} /> : <BannerPreview config={config} device={device} />}

            <div className="mt-3 space-y-2">
              {seeded && compare === "new" ? (
                <Notice tone="info">
                  Started from your current banner and settings. Your website keeps showing the current banner until you press <strong>Publish</strong>.
                </Notice>
              ) : null}
              {!server.isLive && server.published ? <Notice tone="warn">Your published Full Banner isn't showing right now because a different hero layout is live. Publish to switch back to it.</Notice> : null}
            </div>
            <p className="mt-3 text-[11px] text-zinc-500">
              This preview is your draft. Nothing here reaches your website until you press <strong className="text-zinc-300">Publish</strong>.
            </p>
          </section>
        </div>
      </div>

      {workflow.confirmPublish ? <PublishDialog replacing={server.isLive} notes={bannerAdvisories(config).map((note) => note.message)} onCancel={() => workflow.setConfirmPublish(false)} onConfirm={() => void workflow.publish()} /> : null}
    </BannerEditorProvider>
  );
}
