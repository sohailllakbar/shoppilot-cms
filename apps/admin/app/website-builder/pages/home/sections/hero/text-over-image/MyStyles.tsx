"use client";

import { applyLook, extractLook, type HeroLook, type TextOverImageConfig } from "@shoppilot/shared";
import { Bookmark, X } from "lucide-react";
import { useEffect, useState } from "react";
import { here } from "../../../../../../lib/local";

type SavedLook = { id: string; name: string; look: HeroLook };

const STORAGE_KEY = "shoppilot_hero_my_looks_v1";
const MAX_LOOKS = 12;

const readLooks = (): SavedLook[] => {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]") as unknown;
    return Array.isArray(parsed) ? (parsed as SavedLook[]).filter((entry) => entry && typeof entry.id === "string" && typeof entry.name === "string" && entry.look) : [];
  } catch {
    return [];
  }
};

/**
 * "My styles": the merchant's own looks, kept in this browser. A look holds
 * design only (fonts, colours, spacing, overlay, buttons, motion), never words
 * or photos, so applying one to a different campaign is always safe.
 */
export function MyStyles({ config, onApply }: { config: TextOverImageConfig; onApply: (next: (current: TextOverImageConfig) => TextOverImageConfig) => void }) {
  const [looks, setLooks] = useState<SavedLook[]>([]);
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState("");

  useEffect(() => setLooks(readLooks()), []);

  const persist = (next: SavedLook[]) => {
    setLooks(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Storage full or blocked: the list still works for this visit.
    }
  };

  const save = () => {
    const label = name.trim().slice(0, 30);
    if (!label) return;
    const entry: SavedLook = { id: `${Date.now()}`, name: label, look: extractLook(config) };
    persist([entry, ...looks].slice(0, MAX_LOOKS));
    setName("");
    setNaming(false);
  };

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="flex items-center gap-1 text-[11px] font-semibold text-zinc-300">
          <Bookmark className="h-3 w-3 text-emerald-400" /> My styles
        </span>
        {looks.map((entry) => (
          <span key={entry.id} className="inline-flex items-center overflow-hidden rounded-md border border-zinc-700 bg-zinc-900 text-[11px] text-zinc-200">
            <button type="button" onClick={() => onApply((current) => applyLook(current, entry.look))} className="px-2 py-1 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400">
              {entry.name}
            </button>
            <button
              type="button"
              aria-label={`Delete my style ${entry.name}`}
              onClick={() => persist(looks.filter((item) => item.id !== entry.id))}
              className="border-l border-zinc-700 px-1.5 py-1 text-zinc-500 hover:bg-zinc-800 hover:text-red-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
        {!naming ? (
          <button type="button" onClick={() => setNaming(true)} className="rounded-md border border-dashed border-emerald-600/60 px-2 py-1 text-[11px] font-medium text-emerald-300 hover:bg-emerald-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400">
            + Save this look
          </button>
        ) : null}
      </div>
      {naming ? (
        <div className="flex gap-1.5">
          <input
            autoFocus
            aria-label="Name for this look"
            value={name}
            maxLength={30}
            placeholder={`${here().feast} campaign`}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") save();
              if (event.key === "Escape") setNaming(false);
            }}
            className="min-w-0 flex-1 rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1 text-[11px] text-zinc-100 focus:border-emerald-500 focus:outline-none"
          />
          <button type="button" onClick={save} disabled={!name.trim()} className="rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white disabled:opacity-40">
            Save
          </button>
        </div>
      ) : null}
      <p className="text-[10px] leading-4 text-zinc-500">Saved in this browser. Holds the design only, never your words or photos.</p>
    </div>
  );
}
