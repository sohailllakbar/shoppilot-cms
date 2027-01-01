import { cutAtPhotos, isHtml, joinPhotos, linkSign, textBlocks, textParts, type WrittenPart } from "@shoppilot/shared";
import { ArrowDown, ArrowUp, ImagePlus, Link2 } from "lucide-react";
import { Fragment, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { destinationKey, hrefOf, loadDestinations, tidyAddress, type DestinationGroup } from "../lib/destinations";
import { isEasternHere } from "../lib/local";
import { withMovedPhoto, withPhoto, withSign } from "../lib/writtenText";
import { DestinationSelect, otherAddress } from "./DestinationSelect";
import { PhotosField } from "./PhotosField";
import { Input, RowButton } from "./simpleForm";

const signs = [["Heading", "## "], ["Points", "- "], ["Steps", "1. "], ["Quote", "> "]] as const;
const toolButton = "inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-zinc-200 transition hover:bg-zinc-800 sm:px-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-400 aria-pressed:bg-zinc-800 aria-pressed:text-emerald-400";
const iconButton = "grid h-11 w-11 place-items-center rounded-xl border border-zinc-700 text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40";

const wordsClass = "col-start-1 row-start-1 w-full whitespace-pre-wrap break-words p-4 text-base leading-7";

/**
 * The text of a page or an article. The buttons write simple signs before the lines. A photo stands between
 * the words as a photo, and a link names a page of the store, so nobody has to know an address.
 */
export function TextEditor({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const id = useId();
  const parts = cutAtPhotos(value);
  const areas = useRef<Array<HTMLTextAreaElement | null>>([]);
  /** Where the owner wrote last. A tap on a button takes the focus away from the text, but the field still knows its cursor. */
  const place = useRef<{ part: number; cursor?: number } | null>(null);
  const [open, setOpen] = useState<"photo" | "link" | null>(null);
  const [marked, setMarked] = useState("");

  const at = () => {
    const last = parts.length - 1;
    const { part, cursor } = place.current && parts[place.current.part]?.kind === "words" ? place.current : { part: last, cursor: Infinity };
    const most = textOf(part).length;
    const area = areas.current[part];
    return { part, start: Math.min(cursor ?? area?.selectionStart ?? most, most), end: Math.min(cursor ?? area?.selectionEnd ?? most, most) };
  };
  const textOf = (index: number) => {
    const part = parts[index];
    return part?.kind === "words" ? part.text : "";
  };
  const change = (index: number, part: WrittenPart) => onChange(joinPhotos(parts.map((each, position) => (position === index ? part : each))));
  const remember = (part: number) => {
    place.current = { part };
  };
  const goTo = (part: number, cursor: number) =>
    window.requestAnimationFrame(() => {
      areas.current[part]?.focus();
      areas.current[part]?.setSelectionRange(cursor, cursor);
      remember(part);
    });

  const mark = (sign: string) => {
    const { part, start, end } = at();
    const next = withSign(textOf(part), start, end, sign);
    change(part, { kind: "words", text: next.text });
    goTo(part, next.cursor);
  };

  const addPhoto = (src: string) => {
    const { part, end } = at();
    onChange(withPhoto(parts, { part, cursor: end }, { src, alt: "" }));
    setOpen(null);
    place.current = { part: part + 2, cursor: 0 };
  };

  const addLink = (href: string, words: string) => {
    const { part, start, end } = at();
    const text = textOf(part);
    const link = linkSign(href, words);
    const space = start && !/\s$/.test(text.slice(0, start)) ? " " : "";
    change(part, { kind: "words", text: `${text.slice(0, start)}${space}${link}${text.slice(end)}` });
    setOpen(null);
    goTo(part, start + space.length + link.length);
  };

  const openLink = () => {
    const { part, start, end } = at();
    setMarked(textOf(part).slice(start, end));
    setOpen(open === "link" ? null : "link");
  };
  let photos = -1;

  return (
    <div>
      <label htmlFor={`${id}-0`} className="mb-2 block text-sm font-semibold text-zinc-300">Text</label>
      <div className="rounded-xl border border-zinc-700 bg-zinc-900 focus-within:border-emerald-500">
        <div role="group" aria-label="What to put in the text" className="sticky top-[76px] z-10 flex flex-wrap gap-x-1 rounded-t-xl border-b border-zinc-700 bg-zinc-900 p-1">
          {signs.map(([name, sign]) => <button key={name} type="button" onClick={() => mark(sign)} className={toolButton}>{name}</button>)}
          <button type="button" aria-pressed={open === "photo"} onClick={() => setOpen(open === "photo" ? null : "photo")} className={toolButton}><ImagePlus aria-hidden="true" className="h-4 w-4" /> Photo</button>
          <button type="button" aria-pressed={open === "link"} onClick={openLink} className={toolButton}><Link2 aria-hidden="true" className="h-4 w-4" /> Link</button>
        </div>
        {open === "photo" ? <div className="border-b border-zinc-700 p-4"><PhotosField single look="wide" label="A photo in the text" hint="It goes below the paragraph where you wrote last." value={[]} onChange={([src]) => src && addPhoto(src)} /></div> : null}
        {open === "link" ? <LinkForm start={marked} onAdd={addLink} onClose={() => setOpen(null)} /> : null}

        {parts.map((each, index) => {
          if (each.kind === "words") {
            const isOnly = parts.length === 1;
            return (
              // The same words stand behind the field, unseen. They make it as high as its text, so a phone never has two things to scroll.
              <div key={index} className="grid">
                <div aria-hidden="true" className={`invisible ${wordsClass} ${isOnly ? "min-h-[22rem]" : ""}`}>{each.text}{"\n"}</div>
                <textarea
                  ref={(area) => {
                    areas.current[index] = area;
                  }}
                  id={`${id}-${index}`}
                  aria-label={index ? `Text below photo ${index / 2}` : undefined}
                  value={each.text}
                  rows={1}
                  placeholder={isOnly ? "Write here…" : "Write here, or leave this empty"}
                  onFocus={() => remember(index)}
                  onSelect={() => remember(index)}
                  onChange={(event) => {
                    remember(index);
                    change(index, { kind: "words", text: event.target.value });
                  }}
                  className={`${wordsClass} h-full resize-none overflow-hidden bg-transparent text-strong outline-none placeholder:text-zinc-500`}
                />
              </div>
            );
          }
          photos += 1;
          const number = photos;
          return (
            <div key={index} role="group" aria-label={`Photo ${number + 1}`} className="mx-4 flex flex-col gap-4 rounded-xl border border-zinc-700 bg-zinc-950 p-3 sm:flex-row sm:items-start">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={each.src} alt={each.alt} className="max-h-60 w-full rounded-lg object-contain sm:max-h-44 sm:w-56" />
              <div className="min-w-0 flex-1 space-y-3">
                <Input label="What it shows" hint="For people who cannot see it, and for Google." value={each.alt} onChange={(alt) => change(index, { ...each, alt: alt.replace(/[[\]\n]/g, "") })} />
                <div className="flex flex-wrap gap-2">
                  <button type="button" aria-label={`Move photo ${number + 1} up`} onClick={() => onChange(withMovedPhoto(value, number, -1))} className={iconButton}><ArrowUp aria-hidden="true" className="h-4 w-4" /></button>
                  <button type="button" aria-label={`Move photo ${number + 1} down`} onClick={() => onChange(withMovedPhoto(value, number, 1))} className={iconButton}><ArrowDown aria-hidden="true" className="h-4 w-4" /></button>
                  <RowButton danger onClick={() => onChange(joinPhotos([...parts.slice(0, index - 1), { kind: "words", text: [textOf(index - 1), textOf(index + 1)].filter((text) => text.trim()).join("\n\n") }, ...parts.slice(index + 2)]))}>Remove</RowButton>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-1.5 text-sm leading-6 text-zinc-400">Tap on a line and choose what it is. An empty line starts a new part.</p>
    </div>
  );
}

/** Which words, and what they open. */
function LinkForm({ start, onAdd, onClose }: { start: string; onAdd: (href: string, words: string) => void; onClose: () => void }) {
  const [words, setWords] = useState(start.replace(/\s+/g, " ").trim());
  const [groups, setGroups] = useState<DestinationGroup[] | null>(null);
  const [choice, setChoice] = useState("");
  const [address, setAddress] = useState("");
  useEffect(() => {
    let alive = true;
    void loadDestinations().then((found) => alive && setGroups(found));
    return () => {
      alive = false;
    };
  }, []);

  const chosen = groups?.flatMap((group) => group.choices).find((each) => destinationKey(each) === choice);
  const href = choice === otherAddress ? tidyAddress(address) : chosen ? hrefOf(chosen) : "";
  const name = words.trim() || chosen?.label || "";

  return (
    <div className="space-y-4 border-b border-zinc-700 p-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Words that people tap on" placeholder={chosen?.label ?? (isEasternHere() ? "For example: our lawn suits" : "For example: our linen shirts")} value={words} onChange={setWords} />
        <DestinationSelect value={choice} onChange={setChoice} groups={groups ?? []} first={[["", groups ? "Choose…" : "Loading…"]]} />
      </div>
      {choice === otherAddress ? <Input label="Address" placeholder="https://" value={address} onChange={setAddress} /> : null}
      <div className="flex flex-wrap gap-2">
        <RowButton disabled={!href || !name} onClick={() => onAdd(href, name)}>Put it in the text</RowButton>
        <RowButton onClick={onClose}>Cancel</RowButton>
      </div>
    </div>
  );
}

const Words = ({ text }: { text: string }): ReactNode => textParts(text).map((part, index) => (typeof part === "string" ? <Fragment key={index}>{part}</Fragment> : <span key={index} title={part.href} className="font-medium text-strong underline underline-offset-4">{part.words}</span>));

/** The same words as shoppers read them. */
export function TextPreview({ title, excerpt, photo, content }: { title: string; excerpt: string; photo?: string; content: string }) {
  return (
    <div className="space-y-4 break-words rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 text-base leading-7 text-zinc-300 sm:p-7">
      <p className="text-2xl font-semibold leading-8 text-strong">{title || "Title"}</p>
      {excerpt ? <p className="text-zinc-400">{excerpt}</p> : null}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {photo ? <img src={photo} alt="" className="aspect-video w-full rounded-xl object-cover" /> : null}
      {isHtml(content) ? <p>This text has HTML in it. Open the page in your store to see how it looks.</p> : textBlocks(content).map((block, index) => {
        // eslint-disable-next-line @next/next/no-img-element
        if (block.kind === "photo") return <img key={index} src={block.src} alt={block.alt} className="w-full rounded-xl" />;
        if (block.kind === "heading") return <p key={index} className="pt-2 text-xl font-semibold text-strong"><Words text={block.text} /></p>;
        if (block.kind === "list") return <ul key={index} className="list-disc space-y-1.5 pl-5">{block.lines.map((line, at) => <li key={at}><Words text={line} /></li>)}</ul>;
        if (block.kind === "numbers") return <ol key={index} className="list-decimal space-y-1.5 pl-5">{block.lines.map((line, at) => <li key={at}><Words text={line} /></li>)}</ol>;
        return <p key={index} className={`whitespace-pre-line ${block.kind === "quote" ? "border-l-2 border-emerald-500 pl-4 text-strong" : ""}`}><Words text={block.text} /></p>;
      })}
    </div>
  );
}
