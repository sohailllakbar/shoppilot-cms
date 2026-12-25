import { pickImageForDevice } from "../heroCore/images";
import type { HeroDevice, HeroImage, TextOverImageConfig } from "./types";

export * from "../heroCore/images";

/** The photo a device shows for a Text Over Image hero (see `pickImageForDevice` for the fallback rule). */
export const imageForDevice = (config: TextOverImageConfig, device: HeroDevice): HeroImage | null =>
  pickImageForDevice(config.background.images, device);
