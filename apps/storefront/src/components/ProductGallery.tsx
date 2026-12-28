import { rowMoved, rowWay, t } from "@shoppilot/shared";
import type { galleryStrips } from "@shoppilot/shared";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import { useDialogFocus } from "../lib/useDialogFocus";
import { usePrefersReducedMotion } from "../lib/usePrefersReducedMotion";
import { noPhotoImage } from "../lib/storefront";
import { StorePhoto } from "./StorePhoto";
import { WishlistHeartButton } from "./WishlistHeartButton";

type AspectRatio = "portrait" | "square" | "landscape" | "natural";

type ProductGalleryProps = {
  images: string[];
  activeImage: string;
  productName: string;
  productId: string;
  saleLabel?: string;
  savingsLabel: string;
  isFeatured: boolean;
  strips: ReturnType<typeof galleryStrips>;
  imageFit: "cover" | "contain";
  imageAspectRatio: AspectRatio;
  zoomMode: "hover" | "click" | "disabled";
  badgePosition: "top_left" | "top_right" | "bottom_left" | "bottom_right";
  onSelectImage: (image: string) => void;
};

// On a phone 80vw is still about two dots per pixel, and half the file of the full width. Zoom loads the large one.
const photoFiles = { widths: [480, 640, 828, 1080, 1600], defaultWidth: 1080, sizes: "(min-width: 768px) 45vw, (min-width: 640px) 100vw, 80vw" };

const mainAspect: Record<AspectRatio, string> = { portrait: "aspect-[var(--phone-photo-ratio)] md:aspect-[var(--card-ratio)]", square: "aspect-square", landscape: "aspect-[4/3]", natural: "aspect-auto min-h-[420px]" };
const thumbAspect: Record<AspectRatio, string> = { portrait: "aspect-[var(--card-ratio)]", square: "aspect-square", landscape: "aspect-[4/3]", natural: "aspect-[3/4]" };
const badgePlace = { top_left: "start-3 top-3", top_right: "end-3 top-16", bottom_left: "bottom-3 start-3", bottom_right: "bottom-12 end-3" };

/**
 * The photos of a product. One row that a finger swipes and the small photos or the arrows move, or,
 * when the owner chose it, all photos in two columns on a computer. A tap opens them full screen.
 */
export function ProductGallery({ images, activeImage, productName, productId, saleLabel, savingsLabel, isFeatured, strips, imageFit, imageAspectRatio, zoomMode, badgePosition, onSelectImage }: ProductGalleryProps) {
  const photos = images.slice(0, 20);
  const activeIndex = Math.max(photos.indexOf(activeImage), 0);
  const isCalm = usePrefersReducedMotion();
  const [isOpen, setIsOpen] = useState(false);
  const rowRef = useRef<HTMLDivElement>(null);
  const zoomRef = useRef<HTMLDivElement>(null);
  const zoomedRef = useRef("");
  /** Where the row is moving to after a click. The photos it passes on the way are not chosen. */
  const goalRef = useRef<number | null>(null);
  const canOpen = zoomMode !== "disabled";
  const canHoverZoom = zoomMode === "hover";
  const fit = imageFit === "contain" ? "object-contain" : "object-cover";

  const show = (index: number) => {
    const photo = photos[(index + photos.length) % photos.length];
    if (photo) onSelectImage(photo);
  };

  // A small photo, an arrow or another colour chose a photo: the row follows.
  useEffect(() => {
    const row = rowRef.current;
    if (!row?.clientWidth || Math.round(rowMoved(row) / row.clientWidth) === activeIndex) return;
    goalRef.current = activeIndex;
    row.scrollTo({ left: rowWay(row) * activeIndex * row.clientWidth, behavior: isCalm ? "auto" : "smooth" });
  }, [activeIndex, isCalm]);

  // A finger moved the row: the small photos follow.
  const onRowScroll = () => {
    const row = rowRef.current;
    if (!row?.clientWidth) return;
    const position = rowMoved(row) / row.clientWidth;
    const index = Math.round(position);
    if (goalRef.current !== null) {
      if (Math.abs(position - goalRef.current) < 0.02) goalRef.current = null;
      return;
    }
    if (index !== activeIndex && photos[index]) onSelectImage(photos[index]);
  };

  const zoom = (event: MouseEvent<HTMLElement>, photo: string) => {
    const pane = zoomRef.current;
    if (!canHoverZoom || !pane) return;
    const frame = event.currentTarget.getBoundingClientRect();
    const x = clamp((event.clientX - frame.left) / frame.width, 0, 1) * 100;
    const y = clamp((event.clientY - frame.top) / frame.height, 0, 1) * 100;
    pane.style.backgroundPosition = `${x.toFixed(2)}% ${y.toFixed(2)}%`;
    const url = largePhoto(photo);
    if (zoomedRef.current === url) return;
    // It covers the text beside the photo, so it waits until there is something to see.
    zoomedRef.current = url;
    const large = new Image();
    large.onload = () => {
      if (zoomedRef.current !== url) return;
      pane.style.backgroundImage = `url("${url}")`;
      pane.style.opacity = "1";
    };
    large.src = url;
  };
  const closeZoom = () => {
    zoomedRef.current = "";
    if (zoomRef.current) zoomRef.current.style.opacity = "0";
  };

  const frame = (photo: string, index: number, className: string, isFirst: boolean) => (
    <button
      key={photo}
      type="button"
      aria-label={photos.length > 1 ? t("Open photo {index} of {length} of {productName}", { index: index + 1, length: photos.length, productName }) : t("Open the photo of {productName}", { productName })}
      disabled={!canOpen}
      onClick={() => {
        closeZoom();
        onSelectImage(photo);
        setIsOpen(true);
      }}
      onMouseMove={(event) => zoom(event, photo)}
      onMouseLeave={closeZoom}
      className={`relative block overflow-hidden rounded-photo bg-photo-ground focus-visible:outline-none focus-visible:after:absolute focus-visible:after:inset-0 focus-visible:after:border-2 focus-visible:after:border-slate-950 ${canOpen ? "cursor-zoom-in" : "cursor-default"} ${className}`}
    >
      <StorePhoto src={photo} {...photoFiles} alt={index ? t("{productName}, photo {index}", { productName, index: index + 1 }) : productName} {...(isFirst ? { fetchPriority: "high" as const } : { loading: "lazy" as const })} className={`${mainAspect[imageAspectRatio]} w-full ${fit} object-center`} />
    </button>
  );

  const badge = "rounded-control px-2.5 py-1 text-[11px] font-semibold uppercase leading-4 tracking-[0.06em]";
  const badges = (
    <div className={`pointer-events-none absolute z-10 flex flex-wrap gap-1.5 ${badgePlace[badgePosition]}`}>
      {saleLabel ? <span className={`${badge} bg-accent text-on-accent`}>{saleLabel}</span> : null}
      {savingsLabel ? <span className={`${badge} bg-red-700 text-white`}>{savingsLabel}</span> : null}
      {isFeatured && !saleLabel && !savingsLabel ? <span className={`${badge} bg-white text-slate-950`}>{t("Featured")}</span> : null}
    </div>
  );

  return (
    <div className={`min-w-0 md:sticky md:top-24 md:z-10 md:self-start ${strips.left ? "lg:grid lg:grid-cols-[76px_minmax(0,1fr)] lg:gap-3 xl:grid-cols-[88px_minmax(0,1fr)]" : ""}`}>
      {strips.left ? <ThumbStrip photos={photos} activeIndex={activeIndex} productName={productName} aspect={thumbAspect[imageAspectRatio]} isUpright onChoose={show} /> : null}

      <div className="min-w-0">
        <div className="group relative">
          {badges}
          {strips.all ? (
            <div className="hidden gap-3 lg:grid lg:grid-cols-2">
              {/* An odd number would leave a hole at the end, so the first photo takes the whole width. */}
              {photos.map((photo, index) => frame(photo, index, index === 0 && photos.length % 2 ? "col-span-2" : "", index === 0))}
            </div>
          ) : null}
          <div
            ref={rowRef}
            onScroll={onRowScroll}
            onPointerDown={() => (goalRef.current = null)}
            className={`no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain ${strips.all ? "lg:hidden" : ""}`}
          >
            {photos.map((photo, index) => frame(photo, index, "w-full shrink-0 snap-center", index === 0 && !strips.all))}
          </div>
          <WishlistHeartButton productId={productId} name={productName} />
          {photos.length > 1 ? (
            <>
              <span aria-hidden="true" dir="ltr" className="pointer-events-none absolute bottom-3 end-3 rounded-control bg-white/90 px-2.5 py-1 text-xs font-medium tabular-nums text-slate-900 md:hidden">{activeIndex + 1} / {photos.length}</span>
              <div className={`hidden md:contents ${strips.all ? "lg:hidden" : ""}`}>
                <ArrowButton label={t("Previous photo")} onClick={() => show(activeIndex - 1)} className="start-3" isBack />
                <ArrowButton label={t("Next photo")} onClick={() => show(activeIndex + 1)} className="end-3" />
              </div>
            </>
          ) : null}
          {/* Lies over the text beside the photo while the mouse is on the photo. */}
          <div ref={zoomRef} aria-hidden="true" className={`product-zoom-pane pointer-events-none absolute start-[calc(100%+24px)] top-0 z-30 h-full max-h-[80vh] w-[min(572px,calc(100vw-690px))] rounded-photo border border-slate-200 bg-white bg-[length:215%] bg-no-repeat opacity-0 transition-opacity duration-150 ${canHoverZoom ? "hidden [@media(hover:hover)_and_(min-width:1024px)]:block" : "hidden"}`} />
        </div>

        {strips.bottom || strips.phone ? (
          <div className={`mt-2 ${!strips.bottom ? "lg:hidden" : !strips.phone ? "hidden lg:block" : ""}`}>
            <ThumbStrip photos={photos} activeIndex={activeIndex} productName={productName} aspect={thumbAspect[imageAspectRatio]} onChoose={show} />
          </div>
        ) : null}
      </div>

      {isOpen ? <PhotoDialog photos={photos} activeIndex={activeIndex} productName={productName} aspect={thumbAspect[imageAspectRatio]} onShow={show} onClose={() => setIsOpen(false)} /> : null}
    </div>
  );
}

/** The small photos. The frame of the chosen one is drawn inside it, so nothing can cut it off. */
function ThumbStrip({ photos, activeIndex, productName, aspect, isUpright = false, onChoose }: { photos: string[]; activeIndex: number; productName: string; aspect: string; isUpright?: boolean; onChoose: (index: number) => void }) {
  const stripRef = useRef<HTMLDivElement>(null);

  // Keeps the chosen one in sight. Moves only the strip, never the page.
  useEffect(() => {
    const strip = stripRef.current;
    const thumb = strip?.children[activeIndex] as HTMLElement | undefined;
    if (!strip || !thumb) return;
    strip.scrollTo({ left: thumb.offsetLeft - (strip.clientWidth - thumb.offsetWidth) / 2, top: thumb.offsetTop - (strip.clientHeight - thumb.offsetHeight) / 2 });
  }, [activeIndex]);

  const thumbs = photos.map((photo, index) => {
    const isActive = index === activeIndex;
    return (
      <button
        key={photo}
        type="button"
        aria-label={t("Show photo {index} of {productName}", { index: index + 1, productName })}
        aria-current={isActive}
        onClick={() => onChoose(index)}
        className={`relative block shrink-0 overflow-hidden rounded-thumb bg-photo-ground after:pointer-events-none after:absolute after:inset-0 after:border after:transition-colors focus-visible:outline-none focus-visible:after:border-2 focus-visible:after:border-slate-950 ${isUpright ? "w-full" : "w-16 sm:w-[72px]"} ${isActive ? "after:border-slate-950" : "after:border-transparent hover:after:border-slate-400"}`}
      >
        <StorePhoto src={photo} alt="" sizes="100px" loading="lazy" className={`${aspect} w-full object-cover transition-opacity duration-200 ${isActive ? "" : "opacity-60 hover:opacity-100"}`} />
      </button>
    );
  });

  if (!isUpright) return <div ref={stripRef} className="no-scrollbar relative flex gap-2 overflow-x-auto">{thumbs}</div>;
  // As tall as the large photo beside it, however many there are.
  return (
    <div className="relative hidden lg:block">
      <div ref={stripRef} className="no-scrollbar absolute inset-0 flex flex-col gap-2.5 overflow-y-auto">{thumbs}</div>
    </div>
  );
}

function ArrowButton({ label, onClick, className, isBack = false }: { label: string; onClick: () => void; className: string; isBack?: boolean }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className={`absolute top-1/2 z-10 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-control bg-white/90 text-slate-950 opacity-0 transition hover:bg-white focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 group-hover:opacity-100 [@media(hover:none)]:opacity-100 ${className}`}>
      <svg viewBox="0 0 24 24" className={`h-5 w-5 ${isBack ? "ltr:rotate-180" : "rtl:rotate-180"}`} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m9 5 7 7-7 7" />
      </svg>
    </button>
  );
}

/** All photos, full screen. */
function PhotoDialog({ photos, activeIndex, productName, aspect, onShow, onClose }: { photos: string[]; activeIndex: number; productName: string; aspect: string; onShow: (index: number) => void; onClose: () => void }) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const touchRef = useRef<{ x: number; y: number } | null>(null);
  useDialogFocus(true, dialogRef, closeRef, onClose);

  return createPortal(
    <div
      ref={dialogRef}
      className="fixed inset-0 z-50 flex flex-col bg-page"
      role="dialog"
      aria-modal="true"
      aria-label={t("{productName}, photos", { productName })}
      onKeyDown={(event) => {
        if (photos.length < 2) return;
        if (event.key === "ArrowLeft") onShow(activeIndex - rowWay(event.currentTarget));
        if (event.key === "ArrowRight") onShow(activeIndex + rowWay(event.currentTarget));
      }}
      onTouchStart={(event) => {
        const touch = event.touches[0];
        if (touch) touchRef.current = { x: touch.clientX, y: touch.clientY };
      }}
      onTouchEnd={(event) => {
        const touch = event.changedTouches[0];
        const start = touchRef.current;
        touchRef.current = null;
        if (!touch || !start || photos.length < 2) return;
        const x = touch.clientX - start.x;
        if (Math.abs(x) > 70 && Math.abs(x) > Math.abs(touch.clientY - start.y) * 1.6) onShow(activeIndex + (x > 0 ? -1 : 1) * rowWay(event.currentTarget));
      }}
    >
      <div className="flex h-14 shrink-0 items-center justify-between px-4 text-sm font-medium tabular-nums text-slate-950 sm:px-6">
        <span aria-live="polite" dir="ltr">{activeIndex + 1} / {photos.length}</span>
        <button ref={closeRef} type="button" aria-label={t("Close the photos")} onClick={onClose} className="-me-2 grid h-11 w-11 place-items-center text-slate-950 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </div>
      <div className="group relative min-h-0 flex-1 px-2 sm:px-16">
        {photos.length > 1 ? (
          <div className="hidden sm:contents">
            <ArrowButton label={t("Previous photo")} onClick={() => onShow(activeIndex - 1)} className="start-3" isBack />
            <ArrowButton label={t("Next photo")} onClick={() => onShow(activeIndex + 1)} className="end-3" />
          </div>
        ) : null}
        <ZoomStage src={largePhoto(photos[activeIndex] ?? noPhotoImage)} alt={productName} />
      </div>
      {photos.length > 1 ? (
        <div className="mx-auto max-w-full shrink-0 px-4 py-3">
          <ThumbStrip photos={photos} activeIndex={activeIndex} productName={productName} aspect={aspect} onChoose={onShow} />
        </div>
      ) : null}
    </div>,
    document.body
  );
}

/** One photo: a tap comes closer to that point, and a finger or the mouse then moves it. */
function ZoomStage({ src, alt }: { src: string; alt: string }) {
  const [zoomed, setZoomed] = useState(false);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const frameRef = useRef<HTMLDivElement | null>(null);
  const drag = useRef({ active: false, moved: false, startX: 0, startY: 0, baseX: 0, baseY: 0 });
  const SCALE = 2.6;

  useEffect(() => {
    setZoomed(false);
    setOffset({ x: 0, y: 0 });
  }, [src]);

  // Keeps the picture from being dragged past its own edges.
  const limit = (x: number, y: number) => {
    const rect = frameRef.current?.getBoundingClientRect();
    if (!rect) return { x, y };
    const maxX = (rect.width * (SCALE - 1)) / 2;
    const maxY = (rect.height * (SCALE - 1)) / 2;
    return { x: clamp(x, -maxX, maxX), y: clamp(y, -maxY, maxY) };
  };

  const toggle = (clientX: number, clientY: number) => {
    if (zoomed) {
      setZoomed(false);
      setOffset({ x: 0, y: 0 });
      return;
    }
    const rect = frameRef.current?.getBoundingClientRect();
    if (!rect) return setZoomed(true);
    // Zoom toward the point that was clicked.
    const dx = clientX - (rect.left + rect.width / 2);
    const dy = clientY - (rect.top + rect.height / 2);
    setOffset(limit(-dx * (SCALE - 1), -dy * (SCALE - 1)));
    setZoomed(true);
  };

  return (
    <div
      ref={frameRef}
      className={`relative mx-auto flex h-full max-h-full w-full touch-none select-none items-center justify-center overflow-hidden ${zoomed ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in"}`}
      onPointerDown={(event) => {
        drag.current = { active: true, moved: false, startX: event.clientX, startY: event.clientY, baseX: offset.x, baseY: offset.y };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        if (!drag.current.active || !zoomed) return;
        const dx = event.clientX - drag.current.startX;
        const dy = event.clientY - drag.current.startY;
        if (Math.abs(dx) + Math.abs(dy) > 4) drag.current.moved = true;
        setOffset(limit(drag.current.baseX + dx, drag.current.baseY + dy));
      }}
      onPointerUp={(event) => {
        const wasDrag = drag.current.moved;
        drag.current.active = false;
        if (!wasDrag) toggle(event.clientX, event.clientY);
      }}
      onWheel={(event) => {
        if (event.deltaY < 0 && !zoomed) toggle(event.clientX, event.clientY);
        if (event.deltaY > 0 && zoomed) toggle(event.clientX, event.clientY);
      }}
    >
      <StorePhoto
        src={src}
        widths={[1600]}
        defaultWidth={1600}
        sizes="100vw"
        alt={alt}
        draggable={false}
        className="max-h-full max-w-full object-contain transition-transform duration-300 ease-out"
        style={{ transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${zoomed ? SCALE : 1})`, transitionDuration: drag.current.active && zoomed ? "0ms" : undefined }}
      />
      <span className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-control bg-black/60 px-3 py-1 text-xs text-white">
        {zoomed ? t("Drag to look around, tap to go back") : t("Tap or scroll to look closer")}
      </span>
    </div>
  );
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function largePhoto(image: string) {
  if (!image) return noPhotoImage;

  try {
    const url = new URL(image);
    if (url.hostname.includes("images.unsplash.com")) {
      url.searchParams.set("w", "1600");
      url.searchParams.set("q", "90");
      url.searchParams.set("fit", url.searchParams.get("fit") || "crop");
      return url.toString();
    }
    if (url.hostname.includes("res.cloudinary.com")) {
      return image.replace(/\/upload\/(?:[^/]+\/)?/, "/upload/f_auto,q_auto,w_1600/");
    }
  } catch {
    return image;
  }

  return image;
}
