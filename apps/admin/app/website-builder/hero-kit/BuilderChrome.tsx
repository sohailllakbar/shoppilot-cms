"use client";

import type { HeroDevice } from "@shoppilot/shared";
import { AlertCircle, CheckCircle2, ChevronDown, CircleDot, ExternalLink, Eye, History as HistoryIcon, Loader2, Monitor, Redo2, RefreshCw, Rocket, RotateCcw, Save, Smartphone, Tablet, Undo2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { buttonClass } from "./controls";
import { VersionHistory, type HeroVersion } from "./VersionHistory";
import type { BuilderStatus } from "./useDraftWorkflow";

/**
 * The frame every hero builder wears: loading and error states, the toolbar with
 * its device switcher, undo/redo, status chip and Save/Publish buttons, the
 * conflict and "before you can publish" banners, and the publish confirmation.
 * They are presentation only — what Save and Publish do is `useDraftWorkflow`.
 */

/* -------------------------------------------------------------------------- */
/* Loading                                                                     */
/* -------------------------------------------------------------------------- */

export function BuilderLoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="mx-auto max-w-md space-y-3 rounded-lg border border-zinc-800 bg-zinc-950 p-6 text-center">
      <AlertCircle className="mx-auto h-6 w-6 text-red-400" />
      <p className="text-sm font-medium text-strong">The hero builder couldn't load</p>
      <p className="text-xs text-zinc-400">{message}</p>
      <button type="button" className={buttonClass} onClick={onRetry}>
        <RefreshCw className="h-3.5 w-3.5" /> Try again
      </button>
    </div>
  );
}

export function BuilderLoading() {
  return (
    <div className="flex items-center justify-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-24 text-sm text-zinc-400" role="status">
      <Loader2 className="h-4 w-4 animate-spin" /> Loading your hero…
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Toolbar                                                                     */
/* -------------------------------------------------------------------------- */

const deviceTabs: Array<{ value: HeroDevice; label: string; icon: typeof Monitor }> = [
  { value: "desktop", label: "Desktop", icon: Monitor },
  { value: "tablet", label: "Tablet", icon: Tablet },
  { value: "mobile", label: "Mobile", icon: Smartphone }
];

export function DeviceTabs({ device, onChange }: { device: HeroDevice; onChange: (device: HeroDevice) => void }) {
  return (
    <div role="group" aria-label="Preview and edit device" className="inline-flex gap-0.5 rounded-md border border-zinc-700 bg-zinc-950 p-0.5">
      {deviceTabs.map((tab) => {
        const Icon = tab.icon;
        const active = device === tab.value;
        return (
          <button
            key={tab.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(tab.value)}
            className={`inline-flex h-7 items-center gap-1.5 rounded px-2.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${active ? "bg-zinc-700 text-strong" : "text-zinc-400 hover:text-zinc-100"}`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/** The parts of `useDraftWorkflow` the toolbar draws. */
export type WorkflowControls = {
  server: { published: unknown; isLive: boolean };
  busy: null | "saving" | "publishing" | "discarding";
  working: boolean;
  status: BuilderStatus;
  differsFromPublished: boolean;
  canDiscardDraft: boolean;
  saveDraft: () => Promise<void>;
  requestPublish: () => void;
  discardLocal: () => void;
  discardDraft: () => Promise<void>;
  restoreVersion?: (versionId: string) => Promise<void>;
};

const toneClasses: Record<BuilderStatus["tone"], string> = {
  amber: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  blue: "border-sky-500/40 bg-sky-500/10 text-sky-300",
  green: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  zinc: "border-zinc-700 bg-zinc-800 text-zinc-300"
};

export const publishButtonClass =
  "inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-emerald-500 px-3.5 text-xs font-bold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400";

export function BuilderToolbar({
  title,
  subtitle,
  device,
  onDeviceChange,
  history,
  workflow,
  isDirty,
  uploading,
  websiteUrl,
  versions
}: {
  title: string;
  subtitle: string;
  device: HeroDevice;
  onDeviceChange: (device: HeroDevice) => void;
  history: { undo: () => void; redo: () => void; canUndo: boolean; canRedo: boolean };
  workflow: WorkflowControls;
  isDirty: boolean;
  uploading: boolean;
  websiteUrl: string;
  /** Lists a layout's past published versions; when given, a History button appears. */
  versions?: { fetch: () => Promise<HeroVersion<never>[]>; describe: (config: never) => { title: string; photo?: string | null } };
}) {
  const [resetOpen, setResetOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const { server, busy, working, status, differsFromPublished } = workflow;

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-zinc-800 bg-zinc-900 px-3 py-2.5">
      <div className="mr-1 min-w-0">
        <h2 className="text-sm font-semibold text-strong">{title}</h2>
        <p className="text-[11px] text-zinc-500">{subtitle}</p>
      </div>

      <DeviceTabs device={device} onChange={onDeviceChange} />

      <div className="inline-flex gap-0.5" role="group" aria-label="History">
        <button type="button" className={`${buttonClass} w-8 px-0`} onClick={history.undo} disabled={!history.canUndo} title="Undo (Ctrl+Z)" aria-label="Undo">
          <Undo2 className="h-3.5 w-3.5" />
        </button>
        <button type="button" className={`${buttonClass} w-8 px-0`} onClick={history.redo} disabled={!history.canRedo} title="Redo (Ctrl+Shift+Z)" aria-label="Redo">
          <Redo2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {versions && workflow.restoreVersion ? (
        <div className="relative">
          <button type="button" className={buttonClass} aria-haspopup="dialog" aria-expanded={historyOpen} onClick={() => setHistoryOpen((value) => !value)}>
            <HistoryIcon className="h-3.5 w-3.5" /> History
          </button>
          {historyOpen ? (
            <VersionHistory
              busy={working}
              fetchVersions={versions.fetch}
              describe={versions.describe}
              onRestore={(version) => {
                setHistoryOpen(false);
                void workflow.restoreVersion?.(version.id);
              }}
              onClose={() => setHistoryOpen(false)}
            />
          ) : null}
        </div>
      ) : null}

      <div className="relative">
        <button type="button" className={buttonClass} aria-haspopup="menu" aria-expanded={resetOpen} onClick={() => setResetOpen((value) => !value)}>
          <RotateCcw className="h-3.5 w-3.5" /> Reset <ChevronDown className="h-3 w-3" />
        </button>
        {resetOpen ? (
          <div role="menu" className="absolute left-0 top-full z-30 mt-1 w-64 overflow-hidden max-sm:-left-8 rounded-md border border-zinc-700 bg-zinc-900 shadow-xl">
            <button
              role="menuitem"
              type="button"
              disabled={!isDirty}
              onClick={() => {
                setResetOpen(false);
                workflow.discardLocal();
              }}
              className="block w-full px-3 py-2 text-left text-xs text-zinc-200 transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Undo all unsaved changes
              <span className="block text-[11px] text-zinc-500">Back to your last saved draft</span>
            </button>
            <button
              role="menuitem"
              type="button"
              disabled={!workflow.canDiscardDraft}
              onClick={() => {
                setResetOpen(false);
                void workflow.discardDraft();
              }}
              className="block w-full border-t border-zinc-800 px-3 py-2 text-left text-xs text-zinc-200 transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {server.published ? "Discard draft, return to published" : "Discard draft"}
              <span className="block text-[11px] text-zinc-500">{server.published ? "Back to what's live on your website" : "Starts again from the hero in your store"}</span>
            </button>
          </div>
        ) : null}
      </div>

      <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${toneClasses[working ? "zinc" : status.tone]}`} role="status" aria-live="polite">
        {working ? <Loader2 className="h-3 w-3 animate-spin" /> : status.tone === "green" ? <CheckCircle2 className="h-3 w-3" /> : <CircleDot className="h-3 w-3" />}
        {busy === "saving" ? "Saving draft…" : busy === "publishing" ? "Publishing…" : busy === "discarding" ? "Discarding…" : status.label}
      </span>

      <BuilderActions>
        <a href={websiteUrl} target="_blank" rel="noreferrer" className={`${buttonClass} max-lg:hidden`} title="Opens your live website. Unpublished changes aren't shown there.">
          Preview website <ExternalLink className="h-3.5 w-3.5" />
        </a>
        <button type="button" className={buttonClass} onClick={() => void workflow.saveDraft()} disabled={working || uploading || !isDirty} title="Save draft (Ctrl+S)">
          {busy === "saving" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />} Save draft
        </button>
        <button type="button" onClick={workflow.requestPublish} disabled={working || uploading || (!isDirty && !differsFromPublished && server.isLive)} className={publishButtonClass}>
          {busy === "publishing" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Rocket className="h-3.5 w-3.5" />} Publish
        </button>
      </BuilderActions>
    </div>
  );
}

/** Save and publish: in the toolbar on a computer, under the thumb on a phone. */
export function BuilderActions({ children }: { children: ReactNode }) {
  return (
    <div className="ml-auto flex flex-wrap items-center gap-2 max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-20 max-lg:flex-nowrap max-lg:border-t max-lg:border-zinc-700 max-lg:bg-zinc-950 max-lg:p-3 max-lg:pb-[max(0.75rem,env(safe-area-inset-bottom))] max-lg:[&>*]:flex-1">
      <PreviewJump />
      {children}
    </div>
  );
}

/** On a phone the preview is far from the setting being changed: one tap there, one tap back. */
function PreviewJump() {
  const [cameFrom, setCameFrom] = useState<number | null>(null);

  const jump = () => {
    if (cameFrom === null) {
      setCameFrom(window.scrollY);
      document.querySelector('.hero-builder [aria-label="Live preview"]')?.scrollIntoView({ block: "start" });
    } else {
      window.scrollTo({ top: cameFrom });
      setCameFrom(null);
    }
  };

  return (
    <button type="button" className={`${buttonClass} lg:hidden`} onClick={jump}>
      {cameFrom === null ? <Eye className="h-3.5 w-3.5" /> : <Undo2 className="h-3.5 w-3.5" />} {cameFrom === null ? "Preview" : "Go back"}
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/* Banners and dialogs                                                         */
/* -------------------------------------------------------------------------- */

export function ConflictBanner() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-200" role="alert">
      <span>This hero was changed in another tab or by a teammate after you opened it. Your edits here can't be saved over theirs.</span>
      <button type="button" className={buttonClass} onClick={() => window.location.reload()}>
        <RefreshCw className="h-3.5 w-3.5" /> Reload latest
      </button>
    </div>
  );
}

export function ProblemsBanner({ problems }: { problems: string[] }) {
  return (
    <div className="border-b border-red-500/30 bg-red-500/10 px-4 py-2.5" role="alert">
      <p className="text-xs font-semibold text-red-200">Before you can publish:</p>
      <ul className="mt-1 list-disc pl-4 text-xs text-red-200/90">
        {problems.map((problem) => (
          <li key={problem}>{problem}</li>
        ))}
      </ul>
    </div>
  );
}

export function PublishDialog({ replacing, notes = [], onCancel, onConfirm }: { replacing: boolean; notes?: string[]; onCancel: () => void; onConfirm: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onCancel()}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="publish-title" className="w-full max-w-sm rounded-2xl border border-zinc-700 bg-zinc-950 p-5 shadow-xl shadow-black/20">
        <h2 id="publish-title" className="text-sm font-semibold text-strong">Publish this hero?</h2>
        <p className="mt-1.5 text-xs leading-5 text-zinc-400">
          Your website's home page will switch to this hero straight away{replacing ? ", replacing the current one" : ""}. You can keep editing afterwards.
        </p>
        {notes.length ? (
          <div className="mt-3 rounded-md border border-amber-500/30 bg-amber-500/10 p-3">
            <p className="text-xs font-semibold text-amber-200">Worth a look before you publish</p>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[11px] leading-4 text-amber-100/90">
              {notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="mt-3 text-[11px] text-emerald-300">✓ Looks ready: nothing needs your attention.</p>
        )}
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" className={buttonClass} onClick={onCancel} autoFocus>
            Cancel
          </button>
          <button type="button" onClick={onConfirm} className={`${publishButtonClass} gap-1.5`}>
            <Rocket className="h-3.5 w-3.5" /> Publish now
          </button>
        </div>
      </div>
    </div>
  );
}
