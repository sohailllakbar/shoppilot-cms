"use client";

import { MotionConfig, motion } from "motion/react";
import type { Transition } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

/**
 * Motion tokens — the same idea as colour tokens, for physics.
 *
 * Interfaces feel cheap when everything animates on the same generic 200ms
 * ease: nothing has weight, and every element behaves identically whether it's
 * a 6px indicator or a whole panel. These are springs rather than durations
 * because a spring is defined by how a thing *behaves* — a small indicator
 * settles fast and tight, a large surface arrives slower and softer — so
 * motion carries a sense of mass instead of just marking time.
 *
 * Pick by the size and job of what's moving, never by "how long should this
 * take".
 */
export const springs = {
  /** Small indicators travelling between positions. Quick, barely overshoots. */
  glide: { type: "spring", stiffness: 520, damping: 38, mass: 0.8 },
  /** Panels and cards entering or leaving. Has some weight to it. */
  surface: { type: "spring", stiffness: 260, damping: 28 },
  /** Direct manipulation — press and release. Near-instant, no wobble. */
  press: { type: "spring", stiffness: 700, damping: 30 }
} satisfies Record<string, Transition>;

/**
 * Wraps the app so every animation below it respects the viewer's
 * "reduce motion" setting. This is not a nicety: vestibular disorders make
 * large motion genuinely unpleasant, and `reducedMotion="user"` keeps opacity
 * changes while dropping transforms, so the UI stays legible either way.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={springs.surface}>
      {children}
    </MotionConfig>
  );
}

/**
 * A selection highlight that travels to whichever option is currently checked.
 *
 * Measures rather than relying on FLIP. Both layout-animation routes were tried
 * here first and both left the highlight stranded on the *previous* option:
 * per-option indicators sharing a `layoutId` resolve their projection against an
 * element that has already unmounted, and a single `layout` element re-placed
 * in the grid got its inversion transform applied (`translate3d(70px, 54px, 0)`
 * — exactly the distance back to the old cell) and then never animated to zero.
 * Either way the selection rendered on the wrong option, which is worse than no
 * animation at all.
 *
 * Reading the checked option's box and animating explicit x/y/width/height has
 * no hidden state to get stuck in: if the measurement is right the highlight is
 * in the right place, animated or not. It also adapts to options of different
 * sizes, so a segmented control with variable-width labels works unchanged.
 *
 * Usage: spread `containerRef` on the option container, mark the selected
 * option `aria-checked="true"` (which you want for screen readers regardless),
 * and render <TravellingIndicator/> as the container's first child.
 */
export function useTravellingIndicator(value: unknown) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [rect, setRect] = useState<{ x: number; y: number; width: number; height: number } | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const active = container?.querySelector<HTMLElement>('[aria-checked="true"]');
    if (!container || !active) return;
    const containerBox = container.getBoundingClientRect();
    const activeBox = active.getBoundingClientRect();
    // Rounded to whole pixels. A sub-pixel offset (measurements land on things
    // like 85.3438px) puts the element on a fractional boundary, so its border
    // and rounded corners get antialiased across two pixels and read as soft.
    setRect({
      x: Math.round(activeBox.left - containerBox.left),
      y: Math.round(activeBox.top - containerBox.top),
      width: Math.round(activeBox.width),
      height: Math.round(activeBox.height)
    });
  }, [value]);

  return { containerRef, rect };
}

/**
 * Deliberately a plain element with a CSS transition rather than a motion one.
 *
 * Driving it through motion's `animate` did not work here: the measured rect
 * updated correctly in React (verified — it went from "77,61" to "7,7") while
 * the rendered transform stayed pinned at the first value, so the highlight sat
 * on the previously selected option. A transform plus a transition has no
 * internal animation state that can fall out of step with the prop: whatever
 * the last render measured is where the element is.
 *
 * The curve overshoots a little on the way in, which is what reads as weight —
 * a linear ease would feel mechanical. `motion-reduce:` drops the transition
 * for anyone who asked for less motion, so the highlight still lands in the
 * right place, just instantly.
 */
export function TravellingIndicator({
  rect,
  className = ""
}: {
  rect: { x: number; y: number; width: number; height: number } | null;
  className?: string;
}) {
  if (!rect) return null;
  return (
    <span
      aria-hidden
      style={{
        transform: `translate3d(${rect.x}px, ${rect.y}px, 0)`,
        width: rect.width,
        height: rect.height,
        transitionTimingFunction: "cubic-bezier(0.34, 1.4, 0.64, 1)"
      }}
      className={`pointer-events-none absolute left-0 top-0 transition-[transform,width,height] duration-300 motion-reduce:transition-none ${className}`}
    />
  );
}

/**
 * Entrance for content that appears in place (a warning, a revealed field).
 * Rises a few pixels while fading — enough to read as "arrived" rather than
 * "was always there", not enough to make the layout feel unstable.
 */
export function Reveal({
  children,
  className = "",
  delay = 0
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ ...springs.surface, delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
