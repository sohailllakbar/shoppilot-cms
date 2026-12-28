import { isHtml, textBlocks } from "@shoppilot/shared";
import { useId, useRef } from "react";

const signs = [
  ["Heading", "## "],
  ["Points", "- "],
  ["Steps", "1. "],
  ["Quote", "> "]
] as const;
const anySign = /^(#{1,3}|[-*•]|\d+[.)]|>)\s+/;

/** The text of a page. The buttons write simple signs before the lines, and the text below shows how it will look. */
export function PageText({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const id = useId();
  const box = useRef<HTMLTextAreaElement>(null);

  /** Turns the chosen lines into a heading, points or steps, and back when they already are. */
  const mark = (sign: string) => {
    const area = box.current;
    if (!area) return;
    const from = value.lastIndexOf("\n", area.selectionStart - 1) + 1;
    const end = value.indexOf("\n", Math.max(area.selectionEnd - (area.selectionEnd > area.selectionStart ? 1 : 0), from));
    const to = end < 0 ? value.length : end;
    const isNumbers = sign === "1. ";
    const chosen = value.slice(from, to).split("\n");
    // Points with an empty line between them would be many lists of one.
    const lines = chosen.some((line) => line.trim()) && (isNumbers || sign === "- ") ? chosen.filter((line) => line.trim()) : chosen;
    const isOn = lines.every((line) => (isNumbers ? /^\d+[.)]\s/.test(line) : line.startsWith(sign)));
    let step = 0;
    const next = lines.map((line) => (!line.trim() && lines.length > 1 ? line : `${isOn ? "" : isNumbers ? `${++step}. ` : sign}${line.replace(anySign, "")}`)).join("\n");
    // Another kind of block needs an empty line around it, or it is read as one with its neighbours.
    const before = value.slice(0, from);
    const after = value.slice(to);
    const lead = !isOn && before && !before.endsWith("\n\n") ? "\n" : "";
    const tail = !isOn && after && !after.startsWith("\n\n") ? "\n" : "";
    onChange(`${before}${lead}${next}${tail}${after}`);
    const place = from + lead.length + next.length;
    window.requestAnimationFrame(() => {
      area.focus();
      area.setSelectionRange(place, place);
    });
  };

  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold text-zinc-300">Text</label>
      <div className="overflow-hidden rounded-xl border border-zinc-700 bg-zinc-900 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/20">
        <div role="group" aria-label="How the line looks" className="flex gap-1 overflow-x-auto border-b border-zinc-700 p-1 [scrollbar-width:none]">
          {signs.map(([name, sign]) => <button key={name} type="button" onClick={() => mark(sign)} className="min-h-11 shrink-0 rounded-lg px-4 text-sm font-semibold text-zinc-200 transition hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-400">{name}</button>)}
        </div>
        <textarea ref={box} id={id} value={value} rows={14} onChange={(event) => onChange(event.target.value)} className="block w-full resize-y bg-transparent p-4 text-base leading-7 text-strong outline-none" />
      </div>
      <p className="mt-1.5 text-sm leading-6 text-zinc-400">Tap on a line and choose what it is. An empty line starts a new part.</p>
    </div>
  );
}

/** The same words as shoppers read them. */
export function PagePreview({ title, excerpt, content }: { title: string; excerpt: string; content: string }) {
  return (
    <div className="space-y-4 break-words rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 text-base leading-7 text-zinc-300 sm:p-7">
      <p className="text-2xl font-semibold leading-8 text-strong">{title || "Title"}</p>
      {excerpt ? <p className="text-zinc-400">{excerpt}</p> : null}
      {isHtml(content) ? <p>This text has HTML in it. Open the page in your store to see how it looks.</p> : textBlocks(content).map((block, index) => {
        if (block.kind === "heading") return <p key={index} className="pt-2 text-xl font-semibold text-strong">{block.text}</p>;
        if (block.kind === "list") return <ul key={index} className="list-disc space-y-1.5 pl-5">{block.lines.map((line, at) => <li key={at}>{line}</li>)}</ul>;
        if (block.kind === "numbers") return <ol key={index} className="list-decimal space-y-1.5 pl-5">{block.lines.map((line, at) => <li key={at}>{line}</li>)}</ol>;
        return <p key={index} className={`whitespace-pre-line ${block.kind === "quote" ? "border-l-2 border-emerald-500 pl-4 text-strong" : ""}`}>{block.text}</p>;
      })}
    </div>
  );
}
