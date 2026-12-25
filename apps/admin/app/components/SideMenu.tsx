"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { activeHref, type MenuEntry, type MenuLink } from "./adminMenu";

const storageKey = "shoppilot_admin_open_menu";
const firstOpen = ["orders", "products"];

const readOpen = () => {
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(storageKey) ?? "null");
    return Array.isArray(saved) ? saved.map(String) : firstOpen;
  } catch {
    return firstOpen;
  }
};

/** The menu at the side: single pages and groups. The group of the open page is always unfolded. */
export function SideMenu({ menu, pathname, onNavigate }: { menu: MenuEntry[]; pathname: string; onNavigate: () => void }) {
  const [open, setOpen] = useState<string[]>(firstOpen);
  const current = activeHref(menu, pathname);
  const currentGroup = menu.find((entry) => "links" in entry && entry.links.some((link) => link.href === current));
  const currentId = currentGroup && "links" in currentGroup ? currentGroup.id : "";

  useEffect(() => {
    const saved = readOpen();
    setOpen(currentId && !saved.includes(currentId) ? [...saved, currentId] : saved);
  }, [currentId]);

  const toggle = (id: string) => {
    const next = open.includes(id) ? open.filter((other) => other !== id) : [...open, id];
    setOpen(next);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Private browsing: the menu simply forgets.
    }
  };

  return (
    <ul className="space-y-1">
      {menu.map((entry) => {
        if (!("links" in entry)) return <li key={entry.href}><MenuRow link={entry} isCurrent={entry.href === current} onNavigate={onNavigate} /></li>;
        const isOpen = open.includes(entry.id);
        const Icon = entry.icon;
        return (
          <li key={entry.id}>
            <button type="button" aria-expanded={isOpen} onClick={() => toggle(entry.id)} className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-[15px] font-semibold text-zinc-200 transition hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400">
              <Icon className={`h-5 w-5 shrink-0 ${entry.id === currentId ? "text-emerald-400" : "text-zinc-400"}`} />
              <span className="min-w-0 flex-1">{entry.label}</span>
              <ChevronRight aria-hidden="true" className={`h-4 w-4 shrink-0 text-zinc-500 transition-transform motion-reduce:transition-none ${isOpen ? "rotate-90" : ""}`} />
            </button>
            {isOpen ? (
              <ul className="mb-2 ml-5 mt-1 space-y-0.5 border-l border-white/10 pl-2">
                {entry.links.map((link) => <li key={link.href}><MenuRow link={link} isCurrent={link.href === current} onNavigate={onNavigate} isInside /></li>)}
              </ul>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

function MenuRow({ link, isCurrent, onNavigate, isInside = false }: { link: MenuLink; isCurrent: boolean; onNavigate: () => void; isInside?: boolean }) {
  const Icon = link.icon;
  return (
    <Link
      href={link.href}
      onClick={onNavigate}
      aria-current={isCurrent ? "page" : undefined}
      className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${isCurrent ? "bg-emerald-400/15 font-semibold text-white" : `${isInside ? "text-zinc-300" : "font-semibold text-zinc-200"} hover:bg-white/[0.05] hover:text-white`}`}
    >
      <Icon className={`h-5 w-5 shrink-0 ${isCurrent ? "text-emerald-400" : "text-zinc-500"}`} />
      <span className="min-w-0">{link.label}</span>
    </Link>
  );
}
