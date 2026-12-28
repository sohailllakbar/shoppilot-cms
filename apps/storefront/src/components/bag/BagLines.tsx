import { t } from "@shoppilot/shared";
import { Link } from "react-router-dom";
import { optionsText } from "../../lib/productOptions";
import { formatMoney } from "../../lib/storefront";
import { LineIcon } from "../LineIcon";
import { StorePhoto } from "../StorePhoto";
import { Notice } from "../TextField";
import { lineKey, type BagLine, type UsedBag } from "./useBag";

/** What is in the bag. `isLarge` on its own page, small in the window over the page. */
export function BagLines({ used, isLarge = false }: { used: UsedBag; isLarge?: boolean }) {
  const { bag, busy, error, removed, undo } = used;
  return (
    <div>
      {error ? <div className="pt-4"><Notice tone="bad">{error}</Notice></div> : null}
      {removed ? (
        <p role="status" className="mt-4 flex flex-wrap items-center justify-between gap-x-4 rounded-box bg-soft px-4 py-1 text-sm text-slate-800">
          <span className="py-2">{removed.isInWishlist ? t("{name} is in your wishlist now.", { name: removed.line.name }) : t("{name} is out of your bag.", { name: removed.line.name })}</span>
          <button type="button" disabled={busy === "undo"} onClick={() => void undo()} className="link-quiet underline">{t("Undo")}</button>
        </p>
      ) : null}
      <ul className="divide-y divide-slate-200">
        {bag.items.map((line) => <Line key={lineKey(line)} line={line} used={used} isLarge={isLarge} />)}
        {bag.items.length && bag.freeGift ? (
          <li className={`flex items-center gap-4 py-5 ${isLarge ? "sm:gap-6" : ""}`}>
            <StorePhoto src={bag.freeGift.image} widths={[160, 320]} defaultWidth={160} sizes="88px" alt="" className={`aspect-[var(--card-ratio)] shrink-0 rounded-thumb bg-slate-100 object-cover ${isLarge ? "w-24 sm:w-[8.5rem]" : "w-[5.5rem]"}`} />
            <div className="min-w-0 flex-1">
              <h3 className="text-[15px] leading-5 text-slate-950">{bag.freeGift.name}</h3>
              <p className="mt-1 text-sm text-slate-600">{t("Your free gift")}</p>
            </div>
            <p className="text-[15px] text-red-700">{t("Free")}</p>
          </li>
        ) : null}
      </ul>
    </div>
  );
}

function Line({ line, used, isLarge }: { line: BagLine; used: UsedBag; isLarge: boolean }) {
  const isBusy = used.busy === lineKey(line);
  const slug = used.slugOf(line);
  const photo = <StorePhoto src={line.image} widths={[160, 320]} defaultWidth={isLarge ? 320 : 160} sizes={isLarge ? "(min-width: 640px) 136px, 96px" : "88px"} alt="" className="aspect-[var(--card-ratio)] w-full rounded-thumb bg-slate-100 object-cover" />;
  const step = "grid h-11 w-10 place-items-center text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-slate-950 disabled:text-slate-300 disabled:hover:bg-transparent";
  const quiet = "min-h-11 text-sm text-slate-600 underline underline-offset-4 transition-colors hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950";

  return (
    <li className={`flex gap-4 py-5 transition-opacity ${isLarge ? "sm:gap-6 sm:py-7" : ""} ${isBusy ? "opacity-50" : ""}`}>
      <div className={`shrink-0 ${isLarge ? "w-24 sm:w-[8.5rem]" : "w-[5.5rem]"}`}>
        {slug ? <Link to={`/products/${slug}`} tabIndex={-1} aria-hidden="true">{photo}</Link> : photo}
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h3 className={`text-[15px] leading-5 text-slate-950 ${isLarge ? "sm:text-base sm:leading-6" : ""}`}>
              {slug ? <Link to={`/products/${slug}`} className="underline-offset-4 hover:underline">{line.name}</Link> : line.name}
            </h3>
            {line.selectedOptions?.length ? <p className="mt-1 text-sm text-slate-600">{optionsText(line.selectedOptions)}</p> : null}
            {line.quantity > 1 ? <p className="mt-1 text-sm text-slate-600">{t("{amount} each", { amount: formatMoney(line.price) })}</p> : null}
          </div>
          <p className={`whitespace-nowrap text-[15px] text-slate-950 ${isLarge ? "sm:text-base" : ""}`}>{formatMoney(line.total)}</p>
        </div>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-1 pt-3">
          <div className="inline-flex items-center rounded-control border border-slate-300">
            <button type="button" disabled={isBusy || line.quantity <= 1} onClick={() => void used.setQuantity(line, line.quantity - 1)} aria-label={t("One less of {name}", { name: line.name })} className={step}><LineIcon name="minus" className="h-4 w-4" /></button>
            <span aria-live="polite" className="min-w-7 text-center text-[15px] text-slate-950"><span className="sr-only">{t("Quantity")} </span>{line.quantity}</span>
            <button type="button" disabled={isBusy} onClick={() => void used.setQuantity(line, line.quantity + 1)} aria-label={t("One more of {name}", { name: line.name })} className={step}><LineIcon name="plus" className="h-4 w-4" /></button>
          </div>
          <div className="flex flex-wrap gap-x-5">
            {isLarge ? <button type="button" disabled={isBusy} onClick={() => void used.moveToWishlist(line)} className={quiet}>{t("Move to wishlist")}</button> : null}
            <button type="button" disabled={isBusy} onClick={() => void used.remove(line)} aria-label={t("Remove {name}", { name: line.name })} className={quiet}>{t("Remove")}</button>
          </div>
        </div>
      </div>
    </li>
  );
}
