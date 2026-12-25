import { AskWindow } from "@shoppilot/shared/ask";
import { useLocation } from "react-router-dom";

const button = "min-h-12 px-6 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2";

/** A bottom sheet on phones, a small window on larger screens, like the other windows of the store. */
const classes = {
  window: "m-0 mt-auto max-h-[85dvh] w-full max-w-full overflow-y-auto bg-white p-0 text-slate-950 backdrop:bg-black/50 sm:m-auto sm:max-w-md",
  content: "p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-7",
  title: "text-lg font-semibold leading-snug",
  text: "mt-2 text-sm leading-6 text-slate-600",
  buttons: "mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end",
  no: `${button} border border-slate-300 hover:border-slate-950`,
  yes: `${button} bg-slate-950 text-white hover:bg-slate-800`,
  danger: `${button} bg-slate-950 text-white hover:bg-slate-800`
};

export function StoreAskWindow() {
  return <AskWindow page={useLocation().pathname} classes={classes} />;
}
