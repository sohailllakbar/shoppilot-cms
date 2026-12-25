"use client";

import { photoPanels, pickImageForDevice, type HeroDevice, type SplitConfig } from "@shoppilot/shared";
import { SplitHero } from "@shoppilot/shared/react";
import { EyeOff, ImageOff } from "lucide-react";
import { DevicePreviewFrame } from "../../../../../hero-kit/DevicePreviewFrame";
import { storefrontUrl } from "../../../../../../lib/storefront";

/**
 * The live preview.
 *
 * It renders the very same `SplitHero` the storefront uses, inside a box that is
 * exactly as wide as the chosen device (1440 / 820 / 390px) and then scaled down
 * to fit the editor. The hero lays itself out by the width of its own container,
 * so that box *is* a phone or a tablet as far as the hero can tell — no separate
 * "preview version" of the styles exists.
 */
export function SplitPreview({ config, device }: { config: SplitConfig; device: HeroDevice }) {
  const hidden = !config.visibility.enabled || !config.visibility.devices[device];
  const missingPhoto = photoPanels(config).some((panel) => !pickImageForDevice(panel.images, device));

  return (
    <DevicePreviewFrame
      device={device}
      hidden={hidden ? { className: "spl-force-visible", css: ".spl-force-visible .spl{display:block!important;opacity:.35}" } : null}
      overlay={
        <>
          {missingPhoto ? (
            <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-center pt-6">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/70 px-3 py-1.5 text-[13px] font-medium text-white">
                <ImageOff className="h-3.5 w-3.5" /> Add a photo to see your hero
              </span>
            </div>
          ) : null}
          {hidden ? (
            <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-center pt-6">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500 px-3 py-1.5 text-[13px] font-semibold text-black">
                <EyeOff className="h-3.5 w-3.5" />
                {config.visibility.enabled ? `Hidden on ${device} (Advanced → Show on)` : "Hidden on the website (Advanced → Show this hero)"}
              </span>
            </div>
          ) : null}
        </>
      }
    >
      {({ viewportHeight, headerOffset }) => <SplitHero config={config} previewDevice={device} viewportHeight={viewportHeight} headerOffset={headerOffset} scopeKey="preview" />}
    </DevicePreviewFrame>
  );
}

/** The merchant's real website, as visitors see it right now — the "before" in the upgrade comparison. */
export function CurrentWebsitePreview({ device }: { device: HeroDevice }) {
  return (
    <DevicePreviewFrame device={device} chrome={false}>
      {({ viewportHeight }) => (
        <iframe title="Your current website" src={storefrontUrl()} loading="lazy" style={{ display: "block", width: "100%", height: viewportHeight, border: 0 }} />
      )}
    </DevicePreviewFrame>
  );
}
