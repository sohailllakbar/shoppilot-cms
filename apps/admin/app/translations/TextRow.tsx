import type { ShopLanguage } from "@shoppilot/shared";
import { useState } from "react";
import { fieldName, type ShopText } from "./types";

const longText = 400;

type TextRowProps = { item: ShopText; language: ShopLanguage; languageName: string; isRtl: boolean; text: string; isReadOnly: boolean; onChange: (text: string) => void };

/** One text of the shop, and the place to write it in the second language. */
export function TextRow({ item, language, languageName, isRtl, text, isReadOnly, onChange }: TextRowProps) {
  const [isOpen, setIsOpen] = useState(false);
  const isLong = item.source.length > longText;
  const rows = Math.min(12, Math.max(1, Math.ceil(Math.max(item.source.length, text.length) / 45), item.source.split("\n").length, text.split("\n").length));
  const place = fieldName(item.field);
  return (
    <li className="grid gap-3 p-4 sm:p-5 md:grid-cols-2 md:gap-6">
      <div className="min-w-0">
        <p className="text-sm leading-6 text-zinc-400">{item.where === item.source ? place : `${item.where} · ${place}`}</p>
        <p dir="auto" className="mt-1 whitespace-pre-line break-words text-base leading-7 text-strong">{isLong && !isOpen ? `${item.source.slice(0, longText)}…` : item.source}</p>
        {isLong ? <button type="button" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)} className="min-h-11 text-sm font-semibold text-emerald-400 underline-offset-4 hover:underline">{isOpen ? "Show less" : "Show all of it"}</button> : null}
      </div>
      <div className="min-w-0">
        <p aria-hidden="true" className="mb-1 text-sm leading-6 text-zinc-400">{languageName}{item.by === "ai" && text === item.text ? " · written by the assistant" : ""}</p>
        <textarea
          lang={language}
          dir={isRtl ? "rtl" : "ltr"}
          rows={rows}
          value={text}
          readOnly={isReadOnly}
          aria-label={`${languageName}: ${item.source.slice(0, 80)}`}
          onChange={(event) => onChange(event.target.value)}
          className="block min-h-12 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-base leading-7 text-strong outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
        />
      </div>
    </li>
  );
}
