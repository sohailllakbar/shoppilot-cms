"use client";

import { ArrowLeft, ArrowRight, ImagePlus, Images, Loader2, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { getApiErrorMessage } from "../lib/api";
import { preparePhoto } from "../lib/photoFile";
import { SiteImageLibrary } from "../website-builder/hero-kit/ImagePicker";
import { uploadHeroImage } from "../website-builder/hero-kit/upload";

type Upload = { id: string; name: string; preview: string; percent: number };

const buttonClass = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-zinc-700 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-900 disabled:cursor-not-allowed disabled:opacity-40";
const iconClass = "grid h-11 flex-1 place-items-center text-zinc-300 transition hover:bg-zinc-800 hover:text-strong disabled:cursor-not-allowed disabled:opacity-30";

const isWebAddress = (value: string) => {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};

/** Photos from the phone or computer. With `single` there is one photo, and a new one takes its place. */
export function PhotosField({ label, hint, value, onChange, single = false, look = "portrait", onUploadingChange }: { label: string; hint?: string; value: string[]; onChange: (urls: string[]) => void; single?: boolean; /** "wide" and "logo" show the whole image, a logo on white. */ look?: "portrait" | "wide" | "logo"; /** Called once when an upload starts and once when it ends. */ onUploadingChange?: (isUploading: boolean) => void }) {
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [problems, setProblems] = useState<string[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const [link, setLink] = useState<string | null>(null);
  const [broken, setBroken] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const waitRef = useRef<HTMLInputElement>(null);
  // Uploads end later: by then the owner may have removed or moved other photos.
  const latest = useRef({ value, onChange });
  latest.current = { value, onChange };
  const isBusy = uploads.length > 0;

  // The browser itself stops the form from being saved without the photos that are still on their way.
  useEffect(() => {
    waitRef.current?.setCustomValidity(isBusy ? "Please wait until the photos are uploaded." : "");
  }, [isBusy]);

  const add = (urls: string[]) => {
    const { value: current, onChange: change } = latest.current;
    const fresh = [...new Set(urls)].filter((url) => !current.includes(url));
    if (fresh.length) change(single ? fresh.slice(-1) : [...current, ...fresh]);
  };

  const upload = async (files: File[]) => {
    const chosen = single ? files.slice(0, 1) : files;
    if (!chosen.length || isBusy) return;
    setProblems([]);
    const waiting = chosen.map((file, index) => ({ id: `${index}-${file.name}`, name: file.name, preview: URL.createObjectURL(file), percent: 0 }));
    setUploads(waiting);
    onUploadingChange?.(true);
    const urls: string[] = [];
    const failed: string[] = [];
    let next = 0;
    // Three at a time is quick, and does not choke a slow phone connection.
    const worker = async () => {
      while (next < chosen.length) {
        const index = next++;
        const file = chosen[index] as File;
        try {
          const { url } = await uploadHeroImage(await preparePhoto(file), (percent) => setUploads((current) => current.map((item, at) => (at === index ? { ...item, percent } : item))));
          urls[index] = url;
        } catch (cause) {
          failed.push(`${file.name}: ${getApiErrorMessage(cause, "The upload failed. Please try again.")}`);
        }
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    add(urls.filter(Boolean));
    setProblems(failed);
    setUploads([]);
    onUploadingChange?.(false);
    waiting.forEach((item) => URL.revokeObjectURL(item.preview));
  };

  const move = (from: number, to: number) => {
    const list = [...value];
    list.splice(to, 0, ...list.splice(from, 1));
    onChange(list);
  };

  const addLink = () => {
    const address = (link ?? "").trim();
    if (!isWebAddress(address)) {
      setProblems(["Please paste a full link that starts with https://"]);
      return;
    }
    setProblems([]);
    add([address]);
    setLink(null);
  };

  const fit = look === "portrait" ? "object-cover" : look === "wide" ? "object-contain" : "object-contain p-2";
  const shape = look === "portrait" ? "aspect-[4/5]" : "aspect-video";
  // Not a class: the dark theme turns white backgrounds dark, and a dark logo would vanish.
  const background = look === "logo" ? { backgroundColor: "#fff" } : undefined;

  return (
    <div role="group" aria-label={label} className="relative">
      <p className="mb-2 text-sm font-semibold text-zinc-300">{label}</p>
      <input ref={waitRef} value="" onChange={() => undefined} tabIndex={-1} aria-hidden="true" className="pointer-events-none absolute bottom-0 left-1/2 h-px w-px opacity-0" />
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setIsDragging(false);
          void upload([...event.dataTransfer.files]);
        }}
        className={`rounded-2xl border border-dashed p-3 transition sm:p-4 ${isDragging ? "border-emerald-500 bg-emerald-500/10" : "border-zinc-700 bg-zinc-950"}`}
      >
        {value.length || isBusy ? (
          <ul className={`mb-4 grid gap-3 ${single ? (look === "wide" ? "max-w-md" : look === "logo" ? "max-w-56" : "max-w-44") : "grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))]"}`}>
            {single && isBusy ? null : value.map((url, index) => (
              <li key={url} className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900">
                <div className={`relative ${shape}`}>
                  {broken.includes(url) ? (
                    <p className="grid h-full place-items-center px-3 text-center text-sm text-amber-300">This photo cannot be shown</p>
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={url} alt={single ? label : `Photo ${index + 1}`} onError={() => setBroken((current) => [...current, url])} style={background} className={`h-full w-full ${fit}`} />
                  )}
                  {single ? null : index === 0 ? (
                    <span className="absolute left-2 top-2 rounded-full bg-emerald-500 px-2.5 py-1 text-xs font-semibold text-zinc-950">Main photo</span>
                  ) : (
                    <button type="button" onClick={() => move(index, 0)} className="absolute inset-x-2 bottom-2 min-h-10 rounded-lg bg-black/75 px-2 text-xs font-semibold text-white hover:bg-black">Make main</button>
                  )}
                </div>
                <div className="flex divide-x divide-zinc-800 border-t border-zinc-800">
                  {single ? null : (
                    <>
                      <button type="button" disabled={index === 0} onClick={() => move(index, index - 1)} aria-label={`Move photo ${index + 1} earlier`} className={iconClass}><ArrowLeft className="h-4 w-4" /></button>
                      <button type="button" disabled={index === value.length - 1} onClick={() => move(index, index + 1)} aria-label={`Move photo ${index + 1} later`} className={iconClass}><ArrowRight className="h-4 w-4" /></button>
                    </>
                  )}
                  <button type="button" onClick={() => onChange(value.filter((item) => item !== url))} aria-label={single ? `Remove ${label}` : `Remove photo ${index + 1}`} className={`${iconClass} text-red-400`}><Trash2 className="h-4 w-4" /></button>
                </div>
              </li>
            ))}
            {uploads.map((item) => (
              <li key={item.id} className={`relative ${shape} overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.preview} alt="" style={background} className={`h-full w-full opacity-40 ${fit}`} />
                <span className="absolute inset-0 grid place-items-center text-sm font-semibold text-strong">{item.percent >= 100 ? <Loader2 className="h-6 w-6 animate-spin" /> : `${item.percent}%`}</span>
              </li>
            ))}
          </ul>
        ) : null}

        <input
          ref={fileRef}
          type="file"
          multiple={!single}
          accept="image/jpeg,image/png,image/webp"
          aria-label={`Choose files: ${label}`}
          tabIndex={-1}
          className="hidden"
          onChange={(event) => {
            void upload([...(event.target.files ?? [])]);
            event.target.value = "";
          }}
        />
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={isBusy} onClick={() => fileRef.current?.click()} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-400">
            <ImagePlus className="h-4 w-4" /> {isBusy ? "Uploading…" : single ? (value.length ? "Change photo" : "Add photo") : "Add photos"}
          </button>
          <button type="button" disabled={isBusy} onClick={() => setIsLibraryOpen(true)} className={buttonClass}><Images className="h-4 w-4" /> Photos in your store</button>
          {link === null ? <button type="button" disabled={isBusy} onClick={() => setLink("")} className="min-h-11 px-2 text-sm text-zinc-400 underline underline-offset-4 hover:text-strong">Use a link</button> : null}
        </div>

        {link !== null ? (
          <div className="mt-3 flex flex-wrap gap-2">
            <input
              autoFocus
              inputMode="url"
              aria-label="Photo link"
              placeholder="https://"
              value={link}
              onChange={(event) => setLink(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter") return;
                event.preventDefault(); // Enter would save the whole form.
                addLink();
              }}
              className="h-11 min-w-0 flex-1 basis-48 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-base text-strong outline-none focus:border-emerald-500 sm:text-sm"
            />
            <button type="button" onClick={addLink} className={buttonClass}>Add</button>
            <button type="button" onClick={() => setLink(null)} className={buttonClass}>Cancel</button>
          </div>
        ) : null}
        {hint ? <p className="mt-3 text-sm leading-6 text-zinc-400">{hint}</p> : null}
        {problems.length ? <ul role="alert" className="mt-3 space-y-1 break-words text-sm text-red-300">{problems.map((problem) => <li key={problem}>{problem}</li>)}</ul> : null}
      </div>

      {isLibraryOpen ? (
        <SiteImageLibrary
          onClose={() => setIsLibraryOpen(false)}
          onPick={(image) => {
            add([image.url]);
            setIsLibraryOpen(false);
          }}
        />
      ) : null}
    </div>
  );
}

/** One photo of this product, for a size or colour. */
export function PhotoChoice({ label, photos, value, onChange }: { label: string; photos: string[]; value: string; onChange: (url: string) => void }) {
  const all = value && !photos.includes(value) ? [value, ...photos] : photos;
  if (!all.length) return <p className="text-sm text-zinc-500">Add product photos first</p>;
  return (
    <div role="group" aria-label={label} className="flex min-w-0 gap-2 overflow-x-auto p-1">
      {all.map((url, index) => (
        <button key={url} type="button" aria-pressed={url === value} aria-label={`Photo ${index + 1}`} onClick={() => onChange(url === value ? "" : url)} className={`h-12 w-11 shrink-0 overflow-hidden rounded-lg border-2 ${url === value ? "border-emerald-400" : "border-transparent opacity-60 hover:opacity-100"}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt="" loading="lazy" className="h-full w-full object-cover" />
        </button>
      ))}
    </div>
  );
}
