import { t, tn } from "@shoppilot/shared";
import { Link } from "react-router-dom";
import type { ShopFinder } from "../pages/finder/loader";
import { useAnswer } from "../lib/storefront";
import { LineIcon } from "./LineIcon";

/** A quiet way out for somebody who does not know what to choose. Only when the shop has questions for them. */
export function FinderLink() {
  const finder = useAnswer<{ finder: ShopFinder | null }>("/api/finder")?.finder;
  if (!finder) return null;
  return (
    <Link to="/finder" className="mt-10 flex items-center gap-4 rounded-box bg-soft px-5 py-5 text-slate-950 transition-colors hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 sm:mt-14 sm:px-8 sm:py-7">
      <LineIcon name="help" className="h-7 w-7 shrink-0" />
      <span className="min-w-0 flex-1">
        <span className="heading block text-lg leading-6 sm:text-xl">{finder.title}</span>
        <span className="mt-0.5 block text-sm leading-5 text-slate-600 sm:text-[15px]">{finder.text || tn(finder.questions.length, "{n} short question", "{n} short questions")}</span>
      </span>
      <span className="shrink-0 text-sm font-medium underline underline-offset-4">{t("Start")}</span>
    </Link>
  );
}
