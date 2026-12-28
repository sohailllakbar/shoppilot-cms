import { rowMoved, rowWay } from "../direction";
import { t } from "../words";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { hrefForLink } from "../heroCore/links";
import { PictureSet, defaultRenderLink, type HeroLinkRenderProps } from "../heroCore/react";
import type { HeroDevice } from "../heroCore/types";
import { buildSliderCss, safeSliderScope } from "./css";
import { shownSlides } from "./normalize";
import type { SliderConfig } from "./types";

export type SliderHeroProps = {
  config: SliderConfig;
  /** Editor only: shows that device's artwork and makes links inert. */
  previewDevice?: HeroDevice;
  renderLink?: (props: HeroLinkRenderProps) => ReactNode;
  scopeKey?: string;
};

const Chevron = ({ dir }: { dir: "left" | "right" }) => (
  <svg className="sld__way" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={dir === "left" ? "M15 18l-6-6 6-6" : "M9 18l6-6-6-6"} />
  </svg>
);

/**
 * The Banner Slider hero. A native scroll-snap track does the sliding, so
 * swiping, keyboard and momentum feel exactly like the phone's own and work
 * without any gesture code. Autoplay is optional, pauses while the visitor
 * hovers, focuses, touches or has the tab hidden, can be paused with a button,
 * and never runs for visitors who prefer reduced motion.
 */
export function SliderHero({ config, previewDevice, renderLink = defaultRenderLink, scopeKey = "main" }: SliderHeroProps) {
  const scope = safeSliderScope(scopeKey);
  const css = useMemo(() => buildSliderCss(config, scopeKey), [config, scopeKey]);
  const slides = useMemo(() => shownSlides(config), [config]);
  const count = slides.length;
  const editor = previewDevice !== undefined;
  const stacked = config.transition !== "slide";

  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [hold, setHold] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(query.matches);
    const onChange = () => setReduced(query.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  const goTo = useCallback(
    (target: number, smooth = true) => {
      const track = trackRef.current;
      if (!count || (!track && !stacked)) return;
      const next = ((target % count) + count) % count;
      if (stacked) return setIndex(next);
      track!.scrollTo({ left: rowWay(track!) * next * track!.clientWidth, behavior: smooth && !reduced ? "smooth" : "auto" });
      setIndex(next);
    },
    [count, reduced, stacked]
  );

  // Keep the dot in step with a swipe.
  const onScroll = useCallback(() => {
    const track = trackRef.current;
    if (!track || !track.clientWidth) return;
    setIndex(Math.round(rowMoved(track) / track.clientWidth));
  }, []);

  // Stay on the right slide if the slider is resized (e.g. a phone rotates).
  useEffect(() => {
    const track = trackRef.current;
    if (stacked || !track || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => track.scrollTo({ left: rowWay(track) * index * track.clientWidth, behavior: "auto" }));
    observer.observe(track);
    return () => observer.disconnect();
  }, [index, stacked]);

  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const running = config.autoplay.enabled && count > 1 && !reduced && !userPaused && !hold && !hidden;
  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => goTo(index + 1), config.autoplay.seconds * 1000);
    return () => window.clearTimeout(timer);
  }, [running, index, config.autoplay.seconds, goTo]);

  const swipe = useRef<{ x: number; y: number } | null>(null);
  const swipeHandlers = stacked
    ? {
        onPointerDown: (event: React.PointerEvent) => void (swipe.current = { x: event.clientX, y: event.clientY }),
        onPointerUp: (event: React.PointerEvent) => {
          const start = swipe.current;
          swipe.current = null;
          if (!start) return;
          const dx = event.clientX - start.x;
          if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(event.clientY - start.y) * 1.5) goTo(index + (dx * rowWay(event.currentTarget) < 0 ? 1 : -1));
        },
        onPointerCancel: () => void (swipe.current = null)
      }
    : {};

  if (!count) return null;

  const label = config.advanced.ariaLabel || t("Featured promotions");
  const canPause = config.autoplay.enabled && count > 1 && !reduced;

  return (
    <section
      id={config.advanced.anchorId || undefined}
      className={`sld-host ${scope}${config.advanced.className ? ` ${config.advanced.className}` : ""}`}
      aria-roledescription={t("carousel")}
      aria-label={label}
    >
      <style>{css}</style>
      <div
        className="sld"
        onMouseEnter={() => setHold(true)}
        onMouseLeave={() => setHold(false)}
        onFocus={() => setHold(true)}
        onBlur={() => setHold(false)}
        onTouchStart={() => setHold(true)}
        onTouchEnd={() => setHold(false)}
      >
        <div className="sld__viewport">
          <div ref={trackRef} className={stacked ? "sld__stack" : "sld__track"} onScroll={stacked ? undefined : onScroll} aria-live={running ? "off" : "polite"} {...swipeHandlers}>
            {slides.map((slide, i) => {
              const href = editor ? null : hrefForLink(slide.link);
              const alt = slide.altText.trim();
              const picture = <PictureSet images={slide.images} previewDevice={previewDevice} altText={alt} imgClassName="sld__img" sizes="100vw" baseWidth={1920} eager={i === 0} />;
              const on = i === index;
              const common = { role: "group", "aria-roledescription": t("slide"), "aria-label": t("{i} of {count}", { i: i + 1, count }), "data-on": on, "aria-hidden": stacked && !on ? true : undefined } as const;
              if (!href) return <div key={slide.id} className="sld__slide" {...common}>{picture}</div>;
              const newTab = slide.newTab;
              return (
                <div key={slide.id} className="sld__slide" {...common}>
                  {renderLink({
                    href,
                    className: "sld__link",
                    target: newTab ? "_blank" : undefined,
                    rel: newTab ? "noopener noreferrer" : undefined,
                    "aria-label": alt || t("Open promotion {i}", { i: i + 1 }),
                    tabIndex: stacked && !on ? -1 : undefined,
                    children: picture
                  })}
                </div>
              );
            })}
          </div>

          {count > 1 && config.controls.arrows ? (
            <>
              <button type="button" className="sld__btn sld__btn--prev" aria-label={t("Previous slide")} onClick={() => goTo(index - 1)}>
                <Chevron dir="left" />
              </button>
              <button type="button" className="sld__btn sld__btn--next" aria-label={t("Next slide")} onClick={() => goTo(index + 1)}>
                <Chevron dir="right" />
              </button>
            </>
          ) : null}

          {count > 1 && (config.controls.dots || canPause) ? (
            <div className="sld__bar">
              {config.controls.dots && config.controls.indicator === "dots"
                ? slides.map((slide, i) => <button key={slide.id} type="button" className="sld__dot" aria-label={t("Go to slide {i}", { i: i + 1 })} aria-current={i === index} onClick={() => goTo(i)} />)
                : null}
              {config.controls.dots && config.controls.indicator === "progress"
                ? slides.map((slide, i) => <button key={slide.id} type="button" className="sld__line" data-run={running} aria-label={t("Go to slide {i}", { i: i + 1 })} aria-current={i === index} onClick={() => goTo(i)} />)
                : null}
              {config.controls.dots && config.controls.indicator === "numbers" ? (
                <span className="sld__count" dir="ltr" aria-hidden="true">
                  {index + 1} / {count}
                </span>
              ) : null}
              {canPause ? (
                <button type="button" className="sld__play" aria-label={userPaused ? t("Start automatic sliding") : t("Pause automatic sliding")} onClick={() => setUserPaused((value) => !value)}>
                  {userPaused ? (
                    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
                  ) : (
                    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 5h4v14H6zM14 5h4v14h-4z" /></svg>
                  )}
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
