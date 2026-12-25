"use client";

import { imageForDevice, type HeroDevice, type TextOverImageConfig } from "@shoppilot/shared";
import { TextOverImageHero } from "@shoppilot/shared/react";
import { EyeOff, ImageOff } from "lucide-react";
import { DevicePreviewFrame } from "../../../../../hero-kit/DevicePreviewFrame";

/**
 * The live preview.
 *
 * It renders the very same `TextOverImageHero` the storefront uses, inside a
 * box that is exactly as wide as the chosen device (1440 / 820 / 390px) and
 * then scaled down to fit the editor. Because the hero's layout reacts to the
 * width of its own container, that box *is* a phone or a tablet as far as the
 * hero can tell — no separate "preview version" of the styles exists.
 */
export function PreviewCanvas({ config, device, replayKey }: { config: TextOverImageConfig; device: HeroDevice; replayKey: number }) {
  const hidden = !config.visibility.enabled || !config.visibility.devices[device];
  const hasPhoto = Boolean(imageForDevice(config, device));

  return (
    <DevicePreviewFrame
      device={device}
      hidden={hidden ? { className: "toi-force-visible", css: ".toi-force-visible .toi{display:block!important;opacity:.35}" } : null}
      overlay={
        <>
          {!hasPhoto ? (
            <div className="pointer-events-none absolute inset-0 flex items-start justify-center pt-6">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/70 px-3 py-1.5 text-[13px] font-medium text-white">
                <ImageOff className="h-3.5 w-3.5" /> Add a background photo to see your hero
              </span>
            </div>
          ) : null}
          {hidden ? (
            <div className="pointer-events-none absolute inset-0 flex items-start justify-center pt-6">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500 px-3 py-1.5 text-[13px] font-semibold text-black">
                <EyeOff className="h-3.5 w-3.5" />
                {config.visibility.enabled ? `Hidden on ${device} (Advanced → Show on)` : "Hidden on the website (Advanced → Show this hero)"}
              </span>
            </div>
          ) : null}
        </>
      }
    >
      {({ viewportHeight, headerOffset }) => (
        <TextOverImageHero config={config} previewDevice={device} viewportHeight={viewportHeight} headerOffset={headerOffset} scopeKey="preview" replayKey={replayKey} />
      )}
    </DevicePreviewFrame>
  );
}
