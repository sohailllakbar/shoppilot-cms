import { useLayoutEffect, useState } from "react";
import type { RefObject } from "react";

/**
 * "Full screen" means "fills what is left of the first screen", so a hero needs
 * to know how much sits above it. Guessing a header height is wrong as soon as a
 * store has an announcement bar or a taller header, so the hero asks the page
 * instead — in page coordinates, so scrolling doesn't matter — and again
 * whenever the page above it changes size (the announcement bar loads late, is
 * dismissed, or the header wraps on a narrow screen).
 *
 * Returns the measured offset in pixels (null until measured, or when
 * `enabled` is false). It also writes `cssVar` onto the host element straight
 * away: this runs from a resize callback, and waiting for React to re-render
 * could let one frame paint with the old height when the announcement bar
 * arrives.
 */
export function useMeasuredOffset(
  hostRef: RefObject<HTMLElement | null>,
  { enabled, cssVar, frameSelector }: { enabled: boolean; cssVar: string; frameSelector: string }
): number | null {
  const [measured, setMeasured] = useState<number | null>(null);

  useLayoutEffect(() => {
    if (!enabled) return;
    const frame = hostRef.current?.querySelector<HTMLElement>(frameSelector);
    if (!frame) return;

    const update = () => {
      const top = Math.max(0, Math.round(frame.getBoundingClientRect().top + window.scrollY));
      hostRef.current?.style.setProperty(cssVar, `${top}px`);
      setMeasured((current) => (current === top ? current : top));
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(document.body);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [enabled, cssVar, frameSelector, hostRef]);

  return measured;
}
