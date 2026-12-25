"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useAdminToast } from "../../components/AdminToast";
import { ApiClientError, getApiErrorMessage } from "../../lib/api";
import { stableStringify } from "./history";

/**
 * What the API reports about a hero layout that keeps a draft and a published
 * copy: the two documents, which revision they are at, and whether the live site
 * is currently showing this layout.
 */
export type DraftState<TConfig> = {
  draft: TConfig | null;
  published: TConfig | null;
  revision: number;
  draftSavedAt: string | null;
  hasUnpublishedChanges: boolean;
  /** Which of the hero layouts the public site is showing right now. */
  liveLayout: string;
  /** True when the live site is rendering this layout's published config. */
  isLive: boolean;
};

export type DraftApi<TConfig, TState extends DraftState<TConfig>> = {
  saveDraft: (config: TConfig, expectedRevision: number) => Promise<TState>;
  publish: (config: TConfig, expectedRevision: number) => Promise<TState>;
  discardDraft: (expectedRevision: number) => Promise<TState>;
  /** Optional: loads a past published version into the draft (never into the live copy). */
  restoreVersion?: (versionId: string, expectedRevision: number) => Promise<TState>;
};

export type BuilderStatus = { tone: "amber" | "blue" | "green" | "zinc"; label: string };

type EditorHandle<TConfig> = {
  config: TConfig;
  serialized: string;
  isDirty: boolean;
  markSaved: (config: TConfig) => void;
  load: (config: TConfig) => void;
};

type Options<TConfig, TState extends DraftState<TConfig>> = {
  initialState: TState;
  api: DraftApi<TConfig, TState>;
  editor: EditorHandle<TConfig>;
  /** The config to show for a state: the draft, else the published copy, else whatever the builder starts from. */
  configFor: (state: { draft: TConfig | null; published: TConfig | null }) => TConfig;
  /** Plain-words reasons the config can't go live yet. Empty when it can. */
  problemsFor: (config: TConfig) => string[];
  /** A photo is still uploading; saving or publishing now would lose it. */
  uploading: boolean;
  /**
   * Whether "discard draft" is offered when nothing was ever published. Text Over
   * Image has nothing to fall back to, so it says no; Split falls back to the
   * classic editor it was upgraded from.
   */
  discardWithoutPublished?: boolean;
  onDirtyChange?: (dirty: boolean) => void;
  onPublished?: () => void;
  /** Called with the new state after a saved draft is discarded. */
  onDiscarded?: (state: TState) => void;
};

/**
 * The save / publish / discard flow shared by every hero builder.
 *
 * It keeps the last server state, runs the three API calls, turns a stale
 * revision (409) into a "reload" banner instead of a silent overwrite, checks
 * the config can go live before asking for confirmation, and warns before the
 * tab is closed with unsaved work. Nothing it does touches the live site except
 * `publish`.
 */
export function useDraftWorkflow<TConfig, TState extends DraftState<TConfig>>({
  initialState,
  api,
  editor,
  configFor,
  problemsFor,
  uploading,
  discardWithoutPublished = false,
  onDirtyChange,
  onPublished,
  onDiscarded
}: Options<TConfig, TState>) {
  const toast = useAdminToast();
  const { config, serialized, isDirty } = editor;

  const [server, setServer] = useState(initialState);
  const [busy, setBusy] = useState<null | "saving" | "publishing" | "discarding">(null);
  const [problems, setProblems] = useState<string[]>([]);
  const [conflict, setConflict] = useState(false);
  const [confirmPublish, setConfirmPublish] = useState(false);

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

  const status: BuilderStatus = useMemo(() => {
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
      const next = await api.saveDraft(config, server.revision);
      setServer(next);
      editor.markSaved(config);
      setProblems([]);
      toast.success("Draft saved. Your live website hasn't changed.");
    } catch (error) {
      handleError(error, "The draft couldn't be saved.");
    } finally {
      setBusy(null);
    }
  }, [busy, uploading, api, config, server.revision, editor, toast, handleError]);

  const requestPublish = () => {
    if (busy) return;
    if (uploading) {
      toast.info("A photo is still uploading — publish once it finishes.");
      return;
    }
    const found = problemsFor(config);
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
      const next = await api.publish(config, server.revision);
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

  /** Throws away what hasn't been saved and goes back to the last saved draft. */
  const discardLocal = () => {
    if (!isDirty) return;
    if (!window.confirm("Throw away the changes you haven't saved?")) return;
    editor.load(configFor(server));
  };

  const canDiscardDraft = Boolean(server.draft) && (server.published ? server.hasUnpublishedChanges : discardWithoutPublished);

  /** Drops the saved draft: back to what is live, or (with nothing live) to the start. */
  const discardDraft = async () => {
    if (!canDiscardDraft) return;
    const question = server.published
      ? "Discard your draft and go back to the version that's live? Your saved draft is lost."
      : "Discard your draft? Your saved draft is lost.";
    if (!window.confirm(question)) return;
    setBusy("discarding");
    try {
      const next = await api.discardDraft(server.revision);
      setServer(next);
      editor.load(configFor(next));
      setProblems([]);
      toast.success(next.published ? "Back to the published version." : "Draft discarded.");
      onDiscarded?.(next);
    } catch (error) {
      handleError(error, "The draft couldn't be discarded.");
    } finally {
      setBusy(null);
    }
  };

  const restoreVersion = async (versionId: string) => {
    if (!api.restoreVersion) return;
    if (editor.isDirty && !window.confirm("Replace your unsaved changes with this older version?")) return;
    setBusy("saving");
    try {
      const next = await api.restoreVersion(versionId, server.revision);
      setServer(next);
      editor.load(configFor(next));
      setProblems([]);
      toast.success("Older version loaded into your draft. Publish it when you're happy.");
    } catch (error) {
      handleError(error, "That version couldn't be loaded.");
    } finally {
      setBusy(null);
    }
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

  return {
    server,
    busy,
    working: busy !== null,
    problems,
    conflict,
    status,
    differsFromPublished,
    canDiscardDraft,
    confirmPublish,
    setConfirmPublish,
    saveDraft,
    requestPublish,
    publish,
    discardLocal,
    discardDraft,
    restoreVersion: api.restoreVersion ? restoreVersion : undefined
  };
}

export type DraftWorkflow<TConfig, TState extends DraftState<TConfig>> = ReturnType<typeof useDraftWorkflow<TConfig, TState>>;

/** Fetches a layout's state once (and again on retry), exposing loading and error for the page to render. */
export function useLoadedState<TState>(fetchState: () => Promise<TState>) {
  const [state, setState] = useState<TState | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState(null);
    setError("");
    fetchState()
      .then((result) => !cancelled && setState(result))
      .catch((loadError) => !cancelled && setError(getApiErrorMessage(loadError, "The hero couldn't be loaded.")));
    return () => {
      cancelled = true;
    };
    // `fetchState` is stable for a builder's lifetime; `attempt` re-runs it.
  }, [attempt]);

  return { state, error, attempt, retry: () => setAttempt((value) => value + 1) };
}
