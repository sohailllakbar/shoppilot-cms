/** The API takes these types, up to 5 MB. */
const uploadTypes = ["image/jpeg", "image/png", "image/webp"];
const maxBytes = 5 * 1024 * 1024;
/** Below this a photo is sent as it is. Photos straight from a phone are 4 to 12 MB. */
const smallEnoughBytes = 1024 * 1024;
const longestSide = 2400;

/** The new width and height, never larger than the original. */
export const fitWithin = (width: number, height: number, limit = longestSide) => {
  const scale = Math.min(1, limit / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
};

/** Makes a photo ready to upload: a large one becomes smaller, and a type the store cannot use becomes JPG. */
export const preparePhoto = async (file: File): Promise<File> => {
  const canSend = uploadTypes.includes(file.type) && file.size <= maxBytes;
  if (canSend && file.size <= smallEnoughBytes) return file;

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    if (canSend) return file;
    throw new Error("This file cannot be used. Please choose a JPG, PNG or WebP photo.");
  }

  const canvas = document.createElement("canvas");
  Object.assign(canvas, fitWithin(bitmap.width, bitmap.height));
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  // PNG and WebP can be see-through, like a logo. JPG would paint that part black.
  const type = file.type === "image/png" || file.type === "image/webp" ? "image/webp" : "image/jpeg";
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.88));

  if (blob && blob.size <= maxBytes && !(canSend && blob.size >= file.size)) return new File([blob], file.name.replace(/\.\w+$/, ""), { type: blob.type });
  if (canSend) return file;
  throw new Error("This photo is too large. Please choose one under 5 MB.");
};
