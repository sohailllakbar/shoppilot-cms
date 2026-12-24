"use client";

import type { HeroImage } from "@shoppilot/shared";
import { ImagePlus, Images, Loader2, Replace, Trash2, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Notice, buttonClass } from "./controls";
import { fetchSiteImages, imageFileProblem, measureImage, uploadHeroImage, type SiteImage } from "./upload";

type ImagePickerProps = {
  label: string;
  value: HeroImage | null;
  onChange: (image: HeroImage | null) => void;
  /** Reported to the builder so Publish waits for an upload that is still running. */
  onBusyChange?: (busy: boolean) => void;
  helper?: string;
  /** Recommended minimum width; a smaller photo gets a quality warning. */
  recommendedWidth?: number;
  optional?: boolean;
  /** Name shown in the "fallback" line when this slot is empty. */
  fallbackName?: string;
};

/**
 * Pick, upload, replace or remove one photo.
 *
 * Files go through the existing `/api/uploads/image` endpoint and come back as
 * a hosted URL — an image is only ever stored as a reference, never as inline
 * data. Photos can also be chosen from those the store already uses.
 */
export function ImagePicker({ label, value, onChange, onBusyChange, helper, recommendedWidth, optional, fallbackName }: ImagePickerProps) {
  const inputId = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const busy = progress !== null;

  useEffect(() => {
    onBusyChange?.(busy);
  }, [busy, onBusyChange]);

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    const problem = imageFileProblem(file);
    if (problem) {
      setError(problem);
      return;
    }

    setProgress(0);
    try {
      const uploaded = await uploadHeroImage(file, setProgress);
      onChange(uploaded);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "The upload failed. Try again.");
    } finally {
      setProgress(null);
    }
  };

  const useExisting = async (image: SiteImage) => {
    setError("");
    setProgress(0);
    try {
      const size = await measureImage(image.url);
      onChange({ url: image.url, ...size });
      setLibraryOpen(false);
    } catch (measureError) {
      setError(measureError instanceof Error ? measureError.message : "That image couldn't be loaded.");
    } finally {
      setProgress(null);
    }
  };

  const lowResolution = value && recommendedWidth && value.width > 0 && value.width < recommendedWidth;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-zinc-300">{label}</span>
        {optional && !value ? <span className="text-[10px] text-zinc-500">Optional</span> : null}
      </div>

      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          void upload(event.dataTransfer.files[0]);
        }}
        className={`flex gap-3 rounded-md border p-2 transition ${dragging ? "border-emerald-500 bg-emerald-500/10" : "border-zinc-700 bg-zinc-900"}`}
      >
        <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded bg-zinc-800">
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value.url} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full w-full flex-col items-center justify-center gap-0.5 text-zinc-600">
              <ImagePlus className="h-4 w-4" />
              <span className="text-[10px]">{fallbackName ? `Uses ${fallbackName}` : "No photo"}</span>
            </span>
          )}
          {busy ? (
            <span className="absolute inset-0 flex items-center justify-center bg-zinc-950/70">
              <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
            </span>
          ) : null}
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-between gap-1.5">
          {value ? (
            <p className="truncate text-[11px] text-zinc-400" title={value.url}>
              {value.width && value.height ? `${value.width} × ${value.height}px` : "Photo added"}
            </p>
          ) : (
            <p className="text-[11px] text-zinc-500">{helper ?? "Drop a photo here, or choose one."}</p>
          )}

          {busy ? (
            <div className="space-y-1" role="status" aria-live="polite">
              <div className="h-1 overflow-hidden rounded-full bg-zinc-700">
                <div className="h-full bg-emerald-500 transition-[width]" style={{ width: `${progress}%` }} />
              </div>
              <p className="text-[10px] text-zinc-500">{progress && progress >= 100 ? "Processing…" : `Uploading… ${progress}%`}</p>
            </div>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              <input
                ref={fileInput}
                id={inputId}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(event) => {
                  void upload(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
              <button type="button" className={buttonClass} onClick={() => fileInput.current?.click()}>
                {value ? <Replace className="h-3.5 w-3.5" /> : <ImagePlus className="h-3.5 w-3.5" />}
                {value ? "Replace" : "Upload"}
              </button>
              <button type="button" className={buttonClass} onClick={() => setLibraryOpen(true)}>
                <Images className="h-3.5 w-3.5" />
                Site images
              </button>
              {value ? (
                <button type="button" className={`${buttonClass} text-red-300 hover:text-red-200`} onClick={() => onChange(null)} aria-label={`Remove ${label}`}>
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </button>
              ) : null}
            </div>
          )}
        </div>
      </div>

      {error ? <Notice tone="error">{error}</Notice> : null}
      {lowResolution ? (
        <Notice tone="warn">
          This photo is {value.width}px wide. For a sharp result use at least {recommendedWidth}px — smaller photos can look soft on large screens.
        </Notice>
      ) : null}

      {libraryOpen ? <SiteImageLibrary onClose={() => setLibraryOpen(false)} onPick={useExisting} /> : null}
    </div>
  );
}

function SiteImageLibrary({ onClose, onPick }: { onClose: () => void; onPick: (image: SiteImage) => void }) {
  const [images, setImages] = useState<SiteImage[] | null>(null);
  const [error, setError] = useState("");
  const dialog = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    fetchSiteImages()
      .then((result) => !cancelled && setImages(result))
      .catch(() => !cancelled && setError("The image list couldn't be loaded."));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    dialog.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-label="Choose a photo already on your site"
        tabIndex={-1}
        className="flex max-h-[80vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-zinc-700 bg-zinc-950 shadow-2xl outline-none"
      >
        <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold text-white">Photos already on your site</h2>
            <p className="text-[11px] text-zinc-500">Products, collections, banners and earlier heroes. Upload new photos with the Upload button.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto p-4">
          {error ? <Notice tone="error">{error}</Notice> : null}
          {!images && !error ? (
            <p className="flex items-center gap-2 py-8 text-xs text-zinc-500" role="status">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading photos…
            </p>
          ) : null}
          {images && images.length === 0 ? <p className="py-8 text-center text-xs text-zinc-500">No photos found yet. Upload one to get started.</p> : null}
          {images && images.length > 0 ? (
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {images.map((image) => (
                <li key={image.url}>
                  <button
                    type="button"
                    onClick={() => onPick(image)}
                    className="group relative block aspect-square w-full overflow-hidden rounded-md border border-zinc-800 bg-zinc-900 transition hover:border-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={image.url} alt={`${image.source} photo`} loading="lazy" className="h-full w-full object-cover" />
                    <span className="absolute inset-x-0 bottom-0 bg-black/60 px-1.5 py-0.5 text-left text-[10px] text-zinc-200 opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
                      {image.source}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </div>
  );
}
