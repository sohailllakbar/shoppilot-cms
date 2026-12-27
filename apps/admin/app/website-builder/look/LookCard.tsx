import { responsiveImage, type StoreDress, type StoreLook } from "@shoppilot/shared";
import { dressStyle } from "../../lib/storeDress";

export type LookPhoto = { image: string; name: string };

/** A small piece of a store in this look, with the owner's own name and photos. */
export function LookCard({ look, dress, storeName, photos, isChosen, isWorn, onChoose }: { look: StoreLook; dress: StoreDress; storeName: string; photos: LookPhoto[]; isChosen: boolean; isWorn: boolean; onChoose: () => void }) {
  const tiles = photos.length ? photos : [{ image: "", name: "Product" }, { image: "", name: "Product" }];
  const inMiddle = look.header === "middle";
  const headingFont = { fontFamily: "var(--font-heading)", fontWeight: "var(--heading-weight)", letterSpacing: "var(--heading-tracking)", color: "rgb(var(--grey-950))" };

  return (
    <button
      type="button"
      role="radio"
      aria-checked={isChosen}
      aria-label={`${look.name}. ${look.about}`}
      onClick={onChoose}
      className={`flex min-w-0 flex-col overflow-hidden rounded-3xl border-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 ${isChosen ? "border-emerald-500" : "border-zinc-800 hover:border-zinc-600"}`}
    >
      <span aria-hidden="true" className="block w-full px-3 pb-4 pt-3" style={{ ...dressStyle(dress), background: "rgb(var(--page))" }}>
        <span className={`flex items-center gap-2 border-b pb-2 ${inMiddle ? "justify-center" : "justify-between"}`} style={{ borderColor: "rgb(var(--grey-200))" }}>
          <span className="truncate text-[15px] leading-6" style={headingFont}>{storeName}</span>
          {inMiddle ? null : <span className="shrink-0 text-[10px]" style={{ color: "rgb(var(--grey-600))" }}>New&ensp;Sale</span>}
        </span>
        <span className="mt-3 block text-center text-[19px] leading-6" style={headingFont}>New in</span>
        <span className="mt-2.5 grid grid-cols-2 gap-2">
          {tiles.slice(0, 2).map(({ image, name }, index) => (
            <span key={index} className="block min-w-0">
              <span className="block overflow-hidden" style={{ aspectRatio: "var(--card-ratio)", borderRadius: "var(--radius-photo)", background: "rgb(var(--photo-ground))" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {image ? <img {...responsiveImage(image, [160, 320], 320)} sizes="160px" alt="" className="h-full w-full object-cover" /> : null}
              </span>
              <span className="mt-1.5 block truncate text-[11px] leading-4" style={{ textAlign: look.cardText, color: "rgb(var(--grey-950))" }}>{name}</span>
            </span>
          ))}
        </span>
        <span className="mt-3 flex min-h-9 items-center justify-center text-center font-semibold" style={{ background: "rgb(var(--brand))", color: "rgb(var(--on-brand))", borderRadius: "var(--radius-button)", fontSize: "11px", letterSpacing: "var(--btn-tracking)", textTransform: look.buttons.capitals ? "uppercase" : "none" }}>Add to bag</span>
      </span>
      <span className={`block w-full flex-1 border-t border-zinc-800 p-3 sm:p-4 ${isChosen ? "bg-emerald-500/10" : "bg-zinc-950"}`}>
        <span className="flex min-h-7 flex-wrap items-center justify-between gap-2">
          <span className="text-base font-semibold text-white">{look.name}</span>
          {isChosen || isWorn ? <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${isChosen ? "bg-emerald-500 text-zinc-950" : "bg-zinc-800 text-zinc-200"}`}>{isWorn ? "Now" : "Chosen"}</span> : null}
        </span>
        <span className="mt-1 block text-sm leading-6 text-zinc-400">{look.about}</span>
      </span>
    </button>
  );
}
