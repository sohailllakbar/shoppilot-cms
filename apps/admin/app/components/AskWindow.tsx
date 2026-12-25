"use client";

import { AskWindow as SharedAskWindow } from "@shoppilot/shared/ask";
import { usePathname } from "next/navigation";

export { ask, type Question } from "@shoppilot/shared/ask";

const button = "min-h-12 rounded-2xl px-5 text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-900 sm:min-h-11";

/** At the bottom of a phone, where a thumb reaches it, and in the middle of a larger screen. */
const classes = {
  window: "m-0 mt-auto max-h-[85dvh] w-full max-w-full overflow-y-auto rounded-t-3xl border border-zinc-700 bg-zinc-900 p-0 text-zinc-100 shadow-2xl backdrop:bg-black/70 sm:m-auto sm:max-w-md sm:rounded-3xl",
  content: "p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-6",
  title: "break-words text-lg font-bold leading-snug text-white",
  text: "mt-2 whitespace-pre-line break-words text-sm leading-6 text-zinc-300",
  buttons: "mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end",
  no: `${button} border border-zinc-600 text-zinc-100 hover:bg-zinc-800 focus-visible:ring-white`,
  yes: `${button} bg-emerald-500 text-zinc-950 hover:bg-emerald-400 focus-visible:ring-emerald-300`,
  danger: `${button} bg-rose-600 text-white hover:bg-rose-500 focus-visible:ring-rose-300`
};

export function AskWindow() {
  return <SharedAskWindow page={usePathname()} classes={classes} />;
}
