"use client";

import {
  cloneConfig,
  configFromLegacyHero,
  heroStylePresets,
  normalizeConfig,
  heroAdvisories,
  publishProblems,
  say,
  type HeroDevice,
  type LegacyHeroFields,
  type TextOverImageConfig
} from "@shoppilot/shared";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  CircleDot,
  History as HistoryIcon,
  ExternalLink,
  Loader2,
  Monitor,
  Redo2,
  RefreshCw,
  Rocket,
  RotateCcw,
  Save,
  Smartphone,
  Tablet,
  Undo2,
  Wand2
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ApiClientError, getApiErrorMessage } from "../../../../../../lib/api";
import { storefrontUrl } from "../../../../../../lib/storefront";
import { useAdminToast } from "../../../../../../components/AdminToast";
import {
  discardTextOverImageDraft,
  fetchTextOverImage,
  fetchTextOverImageHistory,
  publishTextOverImage,
  restoreTextOverImageVersion,
  saveTextOverImageDraft,
  type TextOverImageState
} from "./api";
import { AdvancedPanel } from "./AdvancedPanel";
import { BackgroundPanel } from "./BackgroundPanel";
import { ButtonsPanel } from "./ButtonsPanel";
import { MyStyles } from "./MyStyles";
import { PromoPanel } from "./PromoPanel";
import { StyleGallery } from "./StyleGallery";
import { ContentPanel } from "./ContentPanel";
import { DesignPanel } from "./DesignPanel";
import { LayoutPanel } from "./LayoutPanel";
import { PreviewCanvas } from "./PreviewCanvas";
import { ResponsivePanel } from "./ResponsivePanel";
import { GuidedMode } from "./GuidedMode";
import { analyzeImageUrl } from "../../../../../hero-kit/analyzeImage";
import { OfferWarning } from "../../../../../../components/OfferWarning";
import { PublishDialog } from "../../../../../hero-kit/BuilderChrome";
import { BuilderActions } from "../../../../../hero-kit/BuilderChrome";
import { VersionHistory, type HeroVersion } from "../../../../../hero-kit/VersionHistory";
import { EditorProvider, Notice, buttonClass } from "./ui";
import { stableStringify, useHeroEditor } from "./useHeroEditor";
import { ask } from "../../../../../../components/AskWindow";
import { discardQuestion } from "../../../../../../lib/useLeaveWarning";
import { discardDraftQuestion, olderVersionQuestion } from "../../../../../hero-kit/questions";

const deviceTabs: Array<{ value: HeroDevice; label: string; icon: typeof Monitor }> = [
  { value: "desktop", label: "Desktop", icon: Monitor },
  { value: "tablet", label: "Tablet", icon: Tablet },
  { value: "mobile", label: "Mobile", icon: Smartphone }
];

type Props = {
  /** The classic flat hero fields, used once to seed a hero that has never been saved in this editor. */
  legacyHero: LegacyHeroFields;
  /** Lets the page warn before the merchant switches layouts with unsaved work. */
  onDirtyChange?: (dirty: boolean) => void;
  /** Called after a publish so the page can refresh what it knows about the live hero. */
  onPublished?: () => void;
};

/** Loads the hero from the API, then hands a fully-formed config to the editor. */
export function TextOverImageBuilder(props: Props) {
  const [state, setState] = useState<TextOverImageState | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState(null);
    setError("");
    fetchTextOverImage()
      .then((result) => !cancelled && setState(result))
      .catch((loadError) => !cancelled && setError(getApiErrorMessage(loadError, "The hero couldn't be loaded.")));
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  if (error) {
    return (
      <div className="mx-auto max-w-md space-y-3 rounded-lg border border-zinc-800 bg-zinc-950 p-6 text-center">
        <AlertCircle className="mx-auto h-6 w-6 text-red-400" />
        <p className="text-sm font-medium text-strong">The hero builder couldn't load</p>
        <p className="text-xs text-zinc-400">{error}</p>
        <button type="button" className={buttonClass} onClick={() => setAttempt((value) => value + 1)}>
          <RefreshCw className="h-3.5 w-3.5" /> Try again
        </button>
      </div>
    );
  }

  if (!state) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-24 text-sm text-zinc-400" role="status">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading your hero…
      </div>
    );
  }

  // `key` makes a reload (after "Reload latest") start the editor from scratch.
  return <BuilderEditor key={`${attempt}-${state.revision}-${state.draftSavedAt ?? "new"}`} initialState={state} {...props} />;
}

const initialPhotoMissing = (config: TextOverImageConfig) => !config.background.images.desktop && !config.background.images.tablet && !config.background.images.mobile;

type Status = { tone: "amber" | "blue" | "green" | "zinc"; label: string };

function BuilderEditor({ initialState, legacyHero, onDirtyChange, onPublished }: Props & { initialState: TextOverImageState }) {
  const toast = useAdminToast();
  // An old video hero is what the store shows, whatever was published here before it.
  const published = legacyHero.heroStyle === "video" ? null : initialState.published;
  const seeded = !initialState.draft && !published;
  const initial = useMemo(
    () => normalizeConfig(initialState.draft ?? published ?? configFromLegacyHero(legacyHero)),
    // The editor is keyed on the loaded state, so this only ever runs once per load.
    []
  );

  const editor = useHeroEditor(initial);
  const { config, device, setDevice, isDirty, serialized } = editor;
  const [galleryOpen, setGalleryOpen] = useState(false);
  // Guided is the way in for a hero that has no photo yet; everyone else lands in Advanced, as before.
  const [mode, setMode] = useState<"guided" | "advanced">(() => (initialPhotoMissing(initial) ? "guided" : "advanced"));

  const [server, setServer] = useState(initialState);
  const [busy, setBusy] = useState<null | "saving" | "publishing" | "discarding">(null);
  const [uploading, setUploading] = useState(false);
  const [problems, setProblems] = useState<string[]>([]);
  const [conflict, setConflict] = useState(false);
  const [replayKey, setReplayKey] = useState(0);
  const [resetOpen, setResetOpen] = useState(false);
  const [confirmPublish, setConfirmPublish] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [photoLuminance, setPhotoLuminance] = useState<number | null>(null);
  const backgroundRef = useRef<HTMLDivElement>(null);

  useEffect(() => onDirtyChange?.(isDirty), [isDirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange?.(false), [onDirtyChange]);

  // Closing the tab or reloading with unsaved edits asks first.
  useEffect(() => {
    if (!isDirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty]);

  const publishedSerialized = useMemo(() => (server.published ? stableStringify(server.published) : null), [server.published]);
  const differsFromPublished = publishedSerialized === null || publishedSerialized !== serialized;

  const status: Status = useMemo(() => {
    if (isDirty) return { tone: "amber", label: "Unsaved changes" };
    if (!server.published) return { tone: "blue", label: server.draft ? "Draft saved · not published" : "Not published yet" };
    if (differsFromPublished) return { tone: "blue", label: "Draft saved · not published" };
    if (!server.isLive) return { tone: "amber", label: "Published, but another layout is live" };
    return { tone: "green", label: "Published · live on your website" };
  }, [isDirty, server, differsFromPublished]);

  const handleError = useCallback(
    (error: unknown, fallback: string) => {
      if (error instanceof ApiClientError && error.status === 409) {
        setConflict(true);
        toast.error("This hero was changed somewhere else. Reload to see the latest version.");
        return;
      }
      toast.error(getApiErrorMessage(error, fallback));
    },
    [toast]
  );

  const saveDraft = useCallback(async () => {
    if (busy || uploading) return;
    setBusy("saving");
    try {
      const next = await saveTextOverImageDraft(config, server.revision);
      setServer(next);
      editor.markSaved(config);
      setProblems([]);
      toast.success("Draft saved. Your live website hasn't changed.");
    } catch (error) {
      handleError(error, "The draft couldn't be saved.");
    } finally {
      setBusy(null);
    }
  }, [busy, uploading, config, server.revision, editor, toast, handleError]);

  const requestPublish = () => {
    if (busy) return;
    if (uploading) {
      toast.info("A photo is still uploading — publish once it finishes.");
      return;
    }
    const found = publishProblems(config);
    setProblems(found);
    if (found.length) {
      toast.error("Fix the items listed above the preview, then publish again.");
      return;
    }
    setConfirmPublish(true);
  };

  const publish = async () => {
    setConfirmPublish(false);
    setBusy("publishing");
    try {
      const next = await publishTextOverImage(config, server.revision);
      setServer(next);
      editor.markSaved(config);
      toast.success("Published. Your website now shows this hero.");
      onPublished?.();
    } catch (error) {
      handleError(error, "The hero couldn't be published.");
    } finally {
      setBusy(null);
    }
  };

  // When the publish dialog opens, read the real photo so the readability note
  // is about this photo, not a guess.
  useEffect(() => {
    if (!confirmPublish) return;
    const url = config.background.images.desktop?.url;
    if (!url) {
      setPhotoLuminance(null);
      return;
    }
    let cancelled = false;
    void analyzeImageUrl(url).then((result) => {
      if (cancelled) return;
      const zone = result?.zones.find((item) => item.position === config.responsive.base.contentPosition);
      setPhotoLuminance(zone ? zone.luminance : null);
    });
    return () => {
      cancelled = true;
    };
    // Only when the dialog opens: the photo and position are fixed while it is open.
  }, [confirmPublish]);

  const publishNotes = useMemo(() => (confirmPublish ? heroAdvisories(config, { photoLuminance }).map((note) => note.message) : []), [confirmPublish, config, photoLuminance]);

  const restoreVersion = async (version: HeroVersion) => {
    if (isDirty && !(await ask(olderVersionQuestion))) return;
    setBusy("saving");
    try {
      const next = await restoreTextOverImageVersion(version.id, server.revision);
      setServer(next);
      editor.load(normalizeConfig(next.draft ?? version.config));
      setHistoryOpen(false);
      toast.success("Older version loaded into your draft. Publish it when you're happy.");
    } catch (error) {
      handleError(error, "That version couldn't be loaded.");
    } finally {
      setBusy(null);
    }
  };

  const discardLocal = async () => {
    setResetOpen(false);
    if (!isDirty) return;
    if (!(await ask(discardQuestion))) return;
    editor.load(normalizeConfig(server.draft ?? (legacyHero.heroStyle === "video" ? null : server.published) ?? configFromLegacyHero(legacyHero)));
  };

  const discardDraft = async () => {
    setResetOpen(false);
    if (!server.published) return;
    if (!(await ask(discardDraftQuestion(true)))) return;
    setBusy("discarding");
    try {
      const next = await discardTextOverImageDraft(server.revision);
      setServer(next);
      editor.load(normalizeConfig(next.draft ?? next.published));
      setProblems([]);
      toast.success("Back to the published version.");
    } catch (error) {
      handleError(error, "The draft couldn't be discarded.");
    } finally {
      setBusy(null);
    }
  };

  const applyPreset = (id: string) => {
    const preset = heroStylePresets.find((entry) => entry.id === id);
    if (!preset) return;
    editor.update((draft) => {
      Object.assign(draft, preset.apply(cloneConfig(draft as TextOverImageConfig)));
    });
  };

  // Ctrl/Cmd+S saves the draft, like any document editor.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void saveDraft();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [saveDraft]);

  const openBackground = () => {
    backgroundRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    const toggle = backgroundRef.current?.querySelector<HTMLButtonElement>("h3 button[aria-expanded]");
    if (toggle && toggle.getAttribute("aria-expanded") === "false") toggle.click();
  };

  const toneClasses: Record<Status["tone"], string> = {
    amber: "border-amber-500/40 bg-amber-500/10 text-amber-300",
    blue: "border-sky-500/40 bg-sky-500/10 text-sky-300",
    green: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
    zinc: "border-zinc-700 bg-zinc-800 text-zinc-300"
  };

  const working = busy !== null;

  return (
    <EditorProvider value={editor}>
      <div className="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950 shadow-xl">
        {/* ------------------------------------------------------------ toolbar */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-zinc-800 bg-zinc-900 px-3 py-2.5">
          <div className="mr-1 min-w-0">
            <h2 className="text-sm font-semibold text-strong">Text Over Image</h2>
            <p className="text-[11px] text-zinc-500">{seeded && server.publishedAt === initialState.publishedAt ? "Started from your current hero" : "Hero layout"}</p>
          </div>

          <div role="group" aria-label="Editing mode" className="inline-flex gap-0.5 rounded-md border border-zinc-700 bg-zinc-950 p-0.5">
            {(["guided", "advanced"] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={mode === value}
                onClick={() => setMode(value)}
                className={`inline-flex h-7 items-center rounded px-2.5 text-xs font-medium capitalize transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${mode === value ? "bg-emerald-500 text-zinc-950" : "text-zinc-400 hover:text-zinc-100"}`}
              >
                {value}
              </button>
            ))}
          </div>

          <div role="group" aria-label="Preview and edit device" className="inline-flex gap-0.5 rounded-md border border-zinc-700 bg-zinc-950 p-0.5">
            {deviceTabs.map((tab) => {
              const Icon = tab.icon;
              const active = device === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDevice(tab.value)}
                  className={`inline-flex h-7 items-center gap-1.5 rounded px-2.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${active ? "bg-zinc-700 text-strong" : "text-zinc-400 hover:text-zinc-100"}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="inline-flex gap-0.5" role="group" aria-label="History">
            <button type="button" className={`${buttonClass} w-8 px-0`} onClick={editor.undo} disabled={!editor.canUndo} title="Undo (Ctrl+Z)" aria-label="Undo">
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button type="button" className={`${buttonClass} w-8 px-0`} onClick={editor.redo} disabled={!editor.canRedo} title="Redo (Ctrl+Shift+Z)" aria-label="Redo">
              <Redo2 className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="relative">
            <button type="button" className={buttonClass} aria-haspopup="menu" aria-expanded={resetOpen} onClick={() => setResetOpen((value) => !value)}>
              <RotateCcw className="h-3.5 w-3.5" /> Reset <ChevronDown className="h-3 w-3" />
            </button>
            {resetOpen ? (
              <div role="menu" className="absolute left-0 top-full z-30 mt-1 w-64 overflow-hidden max-sm:-left-8 rounded-md border border-zinc-700 bg-zinc-900 shadow-xl">
                <button role="menuitem" type="button" disabled={!isDirty} onClick={discardLocal} className="block w-full px-3 py-2 text-left text-xs text-zinc-200 transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40">
                  Undo all unsaved changes
                  <span className="block text-[11px] text-zinc-500">Back to your last saved draft</span>
                </button>
                <button role="menuitem" type="button" disabled={!server.published || !server.hasUnpublishedChanges} onClick={discardDraft} className="block w-full border-t border-zinc-800 px-3 py-2 text-left text-xs text-zinc-200 transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40">
                  Discard draft, return to published
                  <span className="block text-[11px] text-zinc-500">Back to what's live on your website</span>
                </button>
              </div>
            ) : null}
          </div>

          <div className="relative">
            <button type="button" className={buttonClass} aria-haspopup="dialog" aria-expanded={historyOpen} onClick={() => setHistoryOpen((value) => !value)}>
              <HistoryIcon className="h-3.5 w-3.5" /> History
            </button>
            {historyOpen ? <VersionHistory busy={busy !== null} fetchVersions={fetchTextOverImageHistory} describe={(raw) => { const c = normalizeConfig(raw); return { title: c.content.heading, photo: c.background.images.desktop?.url }; }} onRestore={(version) => void restoreVersion(version)} onClose={() => setHistoryOpen(false)} /> : null}
          </div>

          <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${toneClasses[working ? "zinc" : status.tone]}`} role="status" aria-live="polite">
            {working ? <Loader2 className="h-3 w-3 animate-spin" /> : status.tone === "green" ? <CheckCircle2 className="h-3 w-3" /> : <CircleDot className="h-3 w-3" />}
            {busy === "saving" ? "Saving draft…" : busy === "publishing" ? "Publishing…" : busy === "discarding" ? "Discarding…" : status.label}
          </span>

          <BuilderActions>
            <a href={storefrontUrl()} target="_blank" rel="noreferrer" className={`${buttonClass} max-lg:hidden`} title="Opens your live website. Unpublished changes aren't shown there.">
              Preview website <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <button type="button" className={buttonClass} onClick={() => void saveDraft()} disabled={working || uploading || !isDirty} title="Save draft (Ctrl+S)">
              {busy === "saving" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />} Save draft
            </button>
            <button
              type="button"
              onClick={requestPublish}
              disabled={working || uploading || (!isDirty && !differsFromPublished && server.isLive)}
              className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-emerald-500 px-3.5 text-xs font-bold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400"
            >
              {busy === "publishing" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Rocket className="h-3.5 w-3.5" />} Publish
            </button>
          </BuilderActions>
        </div>

        {conflict ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-200" role="alert">
            <span>This hero was changed in another tab or by a teammate after you opened it. Your edits here can't be saved over theirs.</span>
            <button type="button" className={buttonClass} onClick={() => window.location.reload()}>
              <RefreshCw className="h-3.5 w-3.5" /> Reload latest
            </button>
          </div>
        ) : null}

        <OfferWarning content={config} className="border-b px-4 py-2.5 text-xs leading-5" />
        {problems.length ? (
          <div className="border-b border-red-500/30 bg-red-500/10 px-4 py-2.5" role="alert">
            <p className="text-xs font-semibold text-red-200">Before you can publish:</p>
            <ul className="mt-1 list-disc pl-4 text-xs text-red-200/90">
              {problems.map((problem) => (
                <li key={problem}>{problem}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {/* --------------------------------------------------------------- body */}
        <div className="grid min-w-0 lg:grid-cols-[minmax(340px,400px)_minmax(0,1fr)]">
          <aside aria-label="Hero settings" className="order-2 border-t border-zinc-800 lg:order-1 lg:max-h-[calc(100vh-190px)] lg:overflow-y-auto lg:border-r lg:border-t-0">
            {mode === "guided" ? (
              <GuidedMode
                onPickStyle={applyPreset}
                onUploadBusy={setUploading}
                onSaveDraft={() => void saveDraft()}
                onPublish={requestPublish}
                onOpenAdvanced={() => setMode("advanced")}
                saving={busy === "saving"}
                publishing={busy === "publishing"}
                canSave={isDirty}
              />
            ) : (
              <>
            <div className="space-y-2 border-b border-zinc-800 bg-zinc-900/40 px-4 py-3">
              <div className="flex items-center gap-1.5">
                <Wand2 className="h-3.5 w-3.5 text-emerald-400" />
                <p className="text-xs font-semibold text-zinc-200">Start from a style</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {heroStylePresets.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    title={say(preset.description)}
                    onClick={() => applyPreset(preset.id)}
                    className="rounded-md border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[11px] font-medium text-zinc-200 transition hover:border-emerald-500 hover:text-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                  >
                    {say(preset.name)}
                  </button>
                ))}
              </div>
              <MyStyles
                config={config}
                onApply={(next) =>
                  editor.update((draft) => {
                    Object.assign(draft, next(cloneConfig(draft as TextOverImageConfig)));
                  })
                }
              />
              <details className="group" onToggle={(event) => setGalleryOpen(event.currentTarget.open)}>
                <summary className="cursor-pointer text-[11px] font-medium text-emerald-300 hover:text-emerald-200">See every style as a picture</summary>
                <div className="mt-2 max-h-[420px] overflow-y-auto pr-1">
                  {galleryOpen ? <StyleGallery config={config} onPick={applyPreset} /> : null}
                </div>
              </details>
              <p className="text-[11px] leading-4 text-zinc-500">Changes the look only — your text, photos and links stay. You can undo it.</p>
            </div>

            <ContentPanel />
            <div ref={backgroundRef}>
              <BackgroundPanel onBusyChange={setUploading} />
            </div>
            <LayoutPanel />
            <DesignPanel />
            <ButtonsPanel />
            <PromoPanel />
            <ResponsivePanel onJumpToPhotos={openBackground} />
            <AdvancedPanel onReplay={() => setReplayKey((value) => value + 1)} />
              </>
            )}
          </aside>

          <section aria-label="Live preview" className="order-1 scroll-mt-20 min-w-0 bg-zinc-950 p-4 lg:order-2 lg:p-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-zinc-400">
                Previewing <strong className="font-semibold text-zinc-200">{device === "desktop" ? "Desktop" : device === "tablet" ? "Tablet" : "Mobile"}</strong>
                {device !== "desktop" ? " — changes to size, position and spacing apply to this device only" : " — the starting point for every device"}
              </p>
              {config.animation.type !== "none" ? (
                <button type="button" className={buttonClass} onClick={() => setReplayKey((value) => value + 1)}>
                  <RotateCcw className="h-3.5 w-3.5" /> Replay animation
                </button>
              ) : null}
            </div>
            <PreviewCanvas config={config} device={device} replayKey={replayKey} />
            {!server.isLive && server.published ? (
              <div className="mt-3">
                <Notice tone="warn">Your published Text Over Image hero isn't showing right now because a different hero layout is live. Publish to switch back to it.</Notice>
              </div>
            ) : null}
            <p className="mt-3 text-[11px] text-zinc-500">
              This preview is your draft. Nothing here reaches your website until you press <strong className="text-zinc-300">Publish</strong>.
            </p>
          </section>
        </div>
      </div>

      {confirmPublish ? <PublishDialog replacing={server.isLive} notes={publishNotes} onCancel={() => setConfirmPublish(false)} onConfirm={() => void publish()} /> : null}
    </EditorProvider>
  );
}
