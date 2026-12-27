"use client";

import { heroPreviewViewport, type HeroDevice } from "@shoppilot/shared";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useStoreDress } from "../../lib/storeDress";

/** The height of the stand-in site header, so "Full screen" is judged against the space the hero really gets. */
export const previewHeaderHeight = 88;

type Props = {
  device: HeroDevice;
  /**
   * Set when the hero is switched off for this device on the real site. The
   * preview still draws it (so it can be edited), dimmed by the given CSS.
   */
  hidden?: { className: string; css: string } | null;
  /** Drawn over the hero — the "Add a photo" and "Hidden on mobile" hints. */
  overlay?: ReactNode;
  /** Draw the stand-in header and "rest of your page" around the hero. On by default. */
  chrome?: boolean;
  children: (frame: { viewportHeight: number; headerOffset: number }) => ReactNode;
};

/**
 * A box exactly as wide as the chosen device (1440 / 820 / 390px), scaled down to
 * fit the editor.
 *
 * Heroes lay themselves out by the width of their own container, so that box *is*
 * a phone or a tablet as far as the hero can tell — the editor never needs a
 * separate "preview version" of the styles. Whatever is rendered inside is judged
 * against a believable page: a header above it and more page below.
 */
export function DevicePreviewFrame({ device, hidden, overlay, chrome = true, children }: Props) {
  const viewport = heroPreviewViewport[device];
  const dress = useStoreDress();
  const slot = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const [available, setAvailable] = useState(0);
  const [contentHeight, setContentHeight] = useState(viewport.height);

  useEffect(() => {
    const slotNode = slot.current;
    const contentNode = content.current;
    if (!slotNode || !contentNode) return;

    const measure = () => {
      setAvailable(slotNode.clientWidth);
      setContentHeight(contentNode.offsetHeight);
    };
    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(slotNode);
    observer.observe(contentNode);
    return () => observer.disconnect();
  }, []);

  const scale = available ? Math.min(1, available / viewport.width) : 1;

  return (
    <div ref={slot} className="device-preview w-full">
      <div className="mx-auto overflow-hidden rounded-lg border border-zinc-700 bg-white shadow-2xl shadow-black/40" style={{ width: viewport.width * scale, height: contentHeight * scale }}>
        <div ref={content} style={{ ...dress, width: viewport.width, transform: `scale(${scale})`, transformOrigin: "top left" }} className={hidden ? hidden.className : undefined}>
          {chrome ? (
            <div className="flex items-center justify-between border-b border-zinc-200 bg-white px-8 text-zinc-400" style={{ height: previewHeaderHeight }}>
              <span className="text-sm font-semibold tracking-wide text-zinc-700">Your store</span>
              <span className="hidden gap-6 text-xs sm:flex" aria-hidden="true">
                <span>New</span>
                <span>Women</span>
                <span>Men</span>
                <span>Sale</span>
              </span>
            </div>
          ) : null}

          <div className="relative">
            {hidden ? <style>{hidden.css}</style> : null}
            {children({ viewportHeight: viewport.height, headerOffset: chrome ? previewHeaderHeight : 0 })}
            {overlay}
          </div>

          {chrome ? (
            <div className="flex h-16 items-center justify-center bg-zinc-50 text-xs text-zinc-400" aria-hidden="true">
              The rest of your page
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
