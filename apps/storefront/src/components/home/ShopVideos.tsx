import { readShopVideo, type ShopVideo } from "@shoppilot/shared";
import { useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { formatMoney, productImage, type Product } from "../../lib/storefront";
import { useDialogFocus } from "../../lib/useDialogFocus";
import type { PageSection } from "../../pages/home/loader";
import { openQuickAdd } from "../quickAddEvents";
import { cardPhoto, StorePhoto } from "../StorePhoto";

type Clip = { product: Product; video: ShopVideo };

const readClips = (section: PageSection): Clip[] =>
  (Array.isArray(section.settings?.videos) ? section.settings.videos : []).flatMap((item) => {
    const product = section.linkedProducts.find(({ _id }) => _id === item?.product);
    const video = typeof item?.url === "string" ? readShopVideo(item.url) : null;
    return product && video ? [{ product, video }] : [];
  });

/** Short videos of what the store sells. Only the photo is loaded; a video starts when a shopper asks for it. */
export function ShopVideos({ section, heading, currency }: { section: PageSection; heading: ReactNode; currency: string }) {
  const [playing, setPlaying] = useState<number | null>(null);
  const clips = readClips(section);
  if (!clips.length) return null;

  return (
    <section className="bg-[#f8f6f2] py-10 sm:py-16 lg:py-24">
      {heading}
      <ul className={`no-scrollbar mx-auto mt-7 flex max-w-[1500px] snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-3 px-3 sm:mt-10 sm:scroll-px-5 sm:gap-4 sm:px-5 lg:scroll-px-8 lg:px-8 ${clips.length < 5 ? "lg:justify-center" : ""}`}>
        {clips.map(({ product }, index) => (
          <li key={`${product._id}-${index}`} className="w-[44%] max-w-[270px] shrink-0 snap-start sm:w-[30%] lg:w-[calc((100%_-_4rem)/5)]">
            <button type="button" onClick={() => setPlaying(index)} aria-label={`Watch the video of ${product.name}`} className="group relative block aspect-[9/16] w-full overflow-hidden bg-slate-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-slate-950">
              <StorePhoto src={productImage(product)} {...cardPhoto} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03] motion-reduce:transition-none" />
              <span className="absolute inset-0 grid place-items-center">
                <span className="grid h-14 w-14 place-items-center rounded-full bg-white/95 text-slate-950 shadow-[0_6px_20px_rgba(0,0,0,0.25)] transition group-hover:scale-110">
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="ml-0.5 h-6 w-6" fill="currentColor"><path d="M8 5.5v13l11-6.500Z" /></svg>
                </span>
              </span>
            </button>
            <Link to={`/products/${product.slug}`} className="mt-2 block py-1 text-sm leading-5 text-slate-800 hover:underline"><span className="line-clamp-2">{product.name}</span></Link>
            <p className="text-sm font-semibold text-slate-950">{formatMoney(product.discountPrice ?? product.price, currency)}</p>
          </li>
        ))}
      </ul>
      {playing !== null && clips[playing] ? <VideoWindow clips={clips} index={playing} currency={currency} onMove={setPlaying} onClose={() => setPlaying(null)} /> : null}
    </section>
  );
}

const roundButton = "grid h-11 w-11 shrink-0 place-items-center rounded-full text-white transition hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-30";

function VideoWindow({ clips, index, currency, onMove, onClose }: { clips: Clip[]; index: number; currency: string; onMove: (index: number) => void; onClose: () => void }) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useDialogFocus(true, panelRef, closeRef, onClose);
  const { product, video } = clips[index]!;
  const title = `Video of ${product.name}`;

  return createPortal(
    <div className="fixed inset-0 z-[60] grid place-items-center bg-black/80">
      <div aria-hidden="true" className="absolute inset-0" onClick={onClose} />
      <div ref={panelRef} role="dialog" aria-modal="true" aria-label={title} className="quick-add-panel relative flex h-dvh w-full flex-col bg-black sm:h-[min(860px,94dvh)] sm:w-[430px]">
        <div className="flex items-center justify-between px-2 py-1 text-white">
          <div className="flex items-center">
            {clips.length > 1 ? (
              <>
                <button type="button" aria-label="Previous video" disabled={index === 0} onClick={() => onMove(index - 1)} className={roundButton}><Arrow d="m15 18-6-6 6-6" /></button>
                <span className="text-sm tabular-nums">{index + 1} / {clips.length}</span>
                <button type="button" aria-label="Next video" disabled={index === clips.length - 1} onClick={() => onMove(index + 1)} className={roundButton}><Arrow d="m9 6 6 6-6 6" /></button>
              </>
            ) : null}
          </div>
          <button ref={closeRef} type="button" aria-label="Close video" onClick={onClose} className={roundButton}><Arrow d="M18 6 6 18M6 6l12 12" /></button>
        </div>
        <div className="min-h-0 flex-1">
          {video.kind === "file" ? (
            <video key={video.src} src={video.src} aria-label={title} autoPlay controls loop playsInline className="h-full w-full object-contain" />
          ) : (
            <iframe key={video.src} src={video.src} title={`${title}, on ${video.site}`} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" className="h-full w-full border-0 bg-black" />
          )}
        </div>
        <div className="flex items-center gap-3 bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <StorePhoto src={productImage(product)} alt="" className="h-16 w-12 shrink-0 object-cover" />
          <div className="min-w-0 flex-1">
            <Link to={`/products/${product.slug}`} onClick={onClose} className="block truncate py-1 text-sm font-medium text-slate-950 hover:underline">{product.name}</Link>
            <p className="text-sm font-semibold text-slate-950">{formatMoney(product.discountPrice ?? product.price, currency)}</p>
          </div>
          <button
            type="button"
            disabled={product.stock <= 0}
            onClick={() => {
              onClose();
              openQuickAdd(product);
            }}
            className="min-h-12 shrink-0 bg-brand px-5 text-sm font-bold text-on-brand transition hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2 disabled:bg-slate-200 disabled:text-slate-600"
          >
            {product.stock > 0 ? "Add to bag" : "Sold out"}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

function Arrow({ d }: { d: string }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;
}
