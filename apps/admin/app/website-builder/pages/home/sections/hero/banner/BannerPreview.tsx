"use client";

import { pickImageForDevice, type BannerConfig, type HeroDevice } from "@shoppilot/shared";
import { BannerHero } from "@shoppilot/shared/react";
import { EyeOff, ImageOff } from "lucide-react";
import { DevicePreviewFrame } from "../../../../../hero-kit/DevicePreviewFrame";

/**
 * The live preview: the very same `BannerHero` the storefront uses, inside a
 * box as wide as the chosen device (1440 / 820 / 390px), scaled to fit.
 */
export function BannerPreview({ config, device }: { config: BannerConfig; device: HeroDevice }) {
  const hidden = !config.visibility.enabled || !config.visibility.devices[device];
  const missing = !pickImageForDevice(config.images, device);

  return (
    <DevicePreviewFrame
      device={device}
      hidden={hidden ? { className: "ban-force-visible", css: ".ban-force-visible .ban{display:block!important;opacity:.35}" } : null}
      overlay={
        <>
          {missing ? (
            <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-center pt-6">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/70 px-3 py-1.5 text-[13px] font-medium text-white">
                <ImageOff className="h-3.5 w-3.5" /> Add your banner image to see it here
              </span>
            </div>
          ) : null}
          {hidden ? (
            <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-center pt-6">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500 px-3 py-1.5 text-[13px] font-semibold text-black">
                <EyeOff className="h-3.5 w-3.5" />
                {config.visibility.enabled ? `Hidden on ${device} (Advanced → Show on)` : "Hidden on the website (Advanced → Show this banner)"}
              </span>
            </div>
          ) : null}
        </>
      }
    >
      {() => <BannerHero config={config} previewDevice={device} scopeKey="preview" />}
    </DevicePreviewFrame>
  );
}
