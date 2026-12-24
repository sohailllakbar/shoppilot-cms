import { analyzePlacement, type PhotoMood, type PlacementSuggestion } from "@shoppilot/shared";

const SAMPLE_WIDTH = 160;
const SAMPLE_HEIGHT = 90;

/**
 * Looks at a photo in the browser (no upload, no paid service) and suggests where text will read best.
 * Returns null when the photo can't be read — for instance a host that doesn't allow pixel access.
 * The centre 16:9 band is analysed, because that is what a wide hero mostly shows.
 */
export async function analyzeImageUrl(url: string): Promise<PlacementSuggestion | null> {
  try {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.decoding = "async";
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("The photo could not be loaded for analysis."));
      image.src = url;
    });
    if (!image.naturalWidth || !image.naturalHeight) return null;

    const canvas = document.createElement("canvas");
    canvas.width = SAMPLE_WIDTH;
    canvas.height = SAMPLE_HEIGHT;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return null;

    const targetRatio = SAMPLE_WIDTH / SAMPLE_HEIGHT;
    const sourceRatio = image.naturalWidth / image.naturalHeight;
    let sx = 0;
    let sy = 0;
    let sw = image.naturalWidth;
    let sh = image.naturalHeight;
    if (sourceRatio > targetRatio) {
      sw = image.naturalHeight * targetRatio;
      sx = (image.naturalWidth - sw) / 2;
    } else {
      sh = image.naturalWidth / targetRatio;
      sy = (image.naturalHeight - sh) / 2;
    }
    context.drawImage(image, sx, sy, sw, sh, 0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT);
    const pixels = context.getImageData(0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT);
    return analyzePlacement({ data: pixels.data, width: SAMPLE_WIDTH, height: SAMPLE_HEIGHT });
  } catch {
    // Cross-origin without CORS, a broken file, or no canvas: the suggestion is a bonus, never a requirement.
    return null;
  }
}

/** The photo's overall brightness, colour intensity and hue, read in the browser. `null` when it can't be read. */
export async function analyzePhotoMood(url: string): Promise<PhotoMood | null> {
  try {
    const image = new Image();
    image.crossOrigin = "anonymous";
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("The photo could not be loaded for analysis."));
      image.src = url;
    });
    const size = 48;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context || !image.naturalWidth) return null;
    context.drawImage(image, 0, 0, size, size);
    const { data } = context.getImageData(0, 0, size, size);

    let lum = 0;
    let sat = 0;
    let x = 0;
    let y = 0;
    const count = size * size;
    for (let i = 0; i < data.length; i += 4) {
      const r = (data[i] ?? 0) / 255;
      const g = (data[i + 1] ?? 0) / 255;
      const b = (data[i + 2] ?? 0) / 255;
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      lum += 0.2126 * r + 0.7152 * g + 0.0722 * b;
      sat += max === 0 ? 0 : (max - min) / max;
      // Hue is averaged as a direction, so red (0°) and magenta (350°) don't cancel out.
      const chroma = max - min;
      if (chroma > 0.05) {
        let hue = max === r ? ((g - b) / chroma) % 6 : max === g ? (b - r) / chroma + 2 : (r - g) / chroma + 4;
        hue *= 60;
        if (hue < 0) hue += 360;
        x += Math.cos((hue * Math.PI) / 180) * chroma;
        y += Math.sin((hue * Math.PI) / 180) * chroma;
      }
    }
    let hue = (Math.atan2(y, x) * 180) / Math.PI;
    if (hue < 0) hue += 360;
    return { luminance: lum / count, saturation: sat / count, hue };
  } catch {
    return null;
  }
}
