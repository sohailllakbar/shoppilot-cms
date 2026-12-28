import { t } from "../words";
import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import type { HeroDevice, HeroVideo } from "./types";

/**
 * A silent, looping video behind the words. It never plays for visitors who
 * prefer reduced motion (they keep the photo), is skipped on phones when the
 * merchant chose to save mobile data, and always comes with a pause button
 * (WCAG 2.2.2). The video sits in the photo layer; the button sits above the
 * overlay, so they share one controller.
 */
export function useHeroVideo(video: HeroVideo | null, hostRef: RefObject<HTMLElement | null>, previewDevice?: HeroDevice) {
  const ref = useRef<HTMLVideoElement>(null);
  const [width, setWidth] = useState<number | null>(null);
  const [reduced, setReduced] = useState(false);
  const [paused, setPaused] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !video) return;
    const read = () => setWidth(host.clientWidth);
    read();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(read);
    observer.observe(host);
    return () => observer.disconnect();
  }, [hostRef, video]);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(query.matches);
    const onChange = () => setReduced(query.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  const phone = previewDevice ? previewDevice === "mobile" : width !== null && width < 640;
  // Until the width is known, nothing renders rather than start a download a phone may not want.
  const show = Boolean(video) && width !== null && !reduced && !(phone && video?.mobile === "photo");

  // React doesn't write the `muted` attribute, and browsers only allow autoplay for
  // video that is muted when it loads — so set it on the element and start it.
  useEffect(() => {
    const element = ref.current;
    if (!show || !element) return;
    element.muted = true;
    void element.play().catch(() => undefined);
  }, [show, video?.url]);

  const toggle = () => {
    const element = ref.current;
    if (!element) return;
    if (element.paused) {
      void element.play().catch(() => undefined);
      setPaused(false);
    } else {
      element.pause();
      setPaused(true);
    }
  };

  return { ref, show, paused, ready, setReady, toggle };
}

export type HeroVideoController = ReturnType<typeof useHeroVideo>;

export function HeroVideoLayer({ video, controller, poster }: { video: HeroVideo; controller: HeroVideoController; poster?: string }) {
  if (!controller.show) return null;
  return (
    <video
      ref={controller.ref}
      className="toi__video"
      data-ready={controller.ready}
      src={video.url}
      poster={poster}
      autoPlay
      muted
      loop
      playsInline
      preload="metadata"
      aria-hidden="true"
      tabIndex={-1}
      onPlaying={() => controller.setReady(true)}
    />
  );
}

export function HeroVideoButton({ controller }: { controller: HeroVideoController }) {
  if (!controller.show) return null;
  const { paused, toggle } = controller;
  return (
    <button type="button" className="toi__vbtn" onClick={toggle} aria-label={paused ? t("Play background video") : t("Pause background video")}>
      {paused ? (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
      ) : (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 5h4v14H6zM14 5h4v14h-4z" /></svg>
      )}
    </button>
  );
}
