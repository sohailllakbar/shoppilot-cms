import { apiBaseUrl, apiFetch, type ApiResponse } from "../../lib/api";
import { getToken } from "../../lib/auth";

export type SiteImage = { url: string; source: string };

/** Images this store's own records already use, for the photo picker. */
export const fetchSiteImages = async () => {
  const response = await apiFetch<{ images: SiteImage[] }>("/api/cms/media/site-images");
  return response.data?.images ?? [];
};

export type UploadedHeroImage = { url: string; width: number; height: number };

/** Loads an image just to read its pixel size. */
export const measureImage = (url: string) =>
  new Promise<{ width: number; height: number }>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () => reject(new Error("That image couldn't be loaded. Check the address or pick another file."));
    image.src = url;
  });

export const allowedImageTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
export const maxImageBytes = 5 * 1024 * 1024;

/** Why a file can't be used, in plain words — or null when it's fine. */
export const imageFileProblem = (file: File): string | null => {
  if (!allowedImageTypes.includes(file.type)) return "Use a JPG, PNG or WebP image.";
  if (file.size > maxImageBytes) return `That file is ${(file.size / 1024 / 1024).toFixed(1)} MB. Images must be 5 MB or smaller.`;
  return null;
};

/**
 * Uploads through the existing image endpoint. `fetch` can't report upload
 * progress, so this one call uses XMLHttpRequest to drive the progress bar.
 */
export const uploadHeroImage = (file: File, onProgress: (percent: number) => void) =>
  new Promise<UploadedHeroImage>((resolve, reject) => {
    const form = new FormData();
    form.append("image", file);

    const request = new XMLHttpRequest();
    request.open("POST", `${apiBaseUrl}/api/uploads/image`);
    const token = getToken();
    if (token) request.setRequestHeader("Authorization", `Bearer ${token}`);

    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    request.onerror = () => reject(new Error("The upload couldn't reach the server. Check your connection and try again."));
    request.ontimeout = () => reject(new Error("The upload took too long. Try again, or use a smaller image."));
    request.timeout = 90_000;

    request.onload = async () => {
      type UploadPayload = ApiResponse<{ url: string; width?: number; height?: number }>;
      let payload: UploadPayload | null = null;
      try {
        payload = JSON.parse(request.responseText) as UploadPayload;
      } catch {
        payload = null;
      }

      const data = payload?.data;
      if (request.status < 200 || request.status >= 300 || !payload?.success || !data?.url) {
        reject(new Error(payload?.message || "The upload failed. Try again."));
        return;
      }

      if (data.width && data.height) {
        resolve({ url: data.url, width: data.width, height: data.height });
        return;
      }

      try {
        resolve({ url: data.url, ...(await measureImage(data.url)) });
      } catch {
        resolve({ url: data.url, width: 0, height: 0 });
      }
    };

    request.send(form);
  });
