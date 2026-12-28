import { Readable } from "node:stream";
import type { RequestHandler } from "express";
import type { UploadApiResponse } from "cloudinary";
import { cloudinary, isCloudinaryConfigured } from "../config/cloudinary.js";
import { ApiError } from "../utils/api-error.js";
import { sendError, sendSuccess } from "../utils/api-response.js";
import type { CopyImageInput } from "../validations/upload.validation.js";

// Each store's uploads go in a folder of their own, so one store's images can be
// told apart from another's in Cloudinary. The shared folder is only a fallback
// for a signed-in admin who has no store, which the data model allows but
// shouldn't happen.
const uploadFolderFor = (storeId: string | null | undefined) => (storeId ? `shoppilot/stores/${storeId}/uploads` : "shoppilot/uploads");

const uploadImageBuffer = (fileBuffer: Buffer, folder: string) => {
  return new Promise<UploadApiResponse>((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image"
      },
      (error, result) => {
        if (error || !result) {
          reject(error ?? new Error("Cloudinary upload failed"));
          return;
        }

        resolve(result);
      }
    );

    Readable.from(fileBuffer).pipe(uploadStream);
  });
};

const answerOf = (photo: UploadApiResponse) => ({
  url: photo.secure_url,
  publicId: photo.public_id,
  // Cloudinary reports the stored size; callers that need to lay an image
  // out before it has loaded (the hero builder) use it instead of
  // downloading the file back just to measure it.
  width: photo.width,
  height: photo.height
});

export const uploadImageController: RequestHandler = async (req, res, next) => {
  try {
    if (!req.file) {
      sendError(res, 400, "Image file is required");
      return;
    }

    if (!isCloudinaryConfigured()) {
      throw new ApiError(500, "Cloudinary is not configured");
    }

    const uploadedImage = await uploadImageBuffer(req.file.buffer, uploadFolderFor(req.authUser?.storeId));

    sendSuccess(res, 201, "Image uploaded successfully", answerOf(uploadedImage));
  } catch (error) {
    next(error instanceof ApiError ? error : new ApiError(502, "Image upload failed"));
  }
};

/** What the photo service says about a link: 400 and 404 are about this photo, everything else is about the service. */
const isAboutThePhoto = (error: unknown) => {
  const status = (error as { http_code?: number } | null)?.http_code;
  return status === 400 || status === 404;
};

/** Copies a photo of the owner's old shop, whose links die when that shop closes. */
export const copyImageController: RequestHandler = async (req, res, next) => {
  try {
    if (!isCloudinaryConfigured()) throw new ApiError(503, "Photos cannot be saved yet, because the photo service is not set up");
    const { url } = req.body as CopyImageInput;
    const photo = await cloudinary.uploader
      .upload(url, {
        folder: uploadFolderFor(req.authUser?.storeId),
        resource_type: "image",
        allowed_formats: ["jpg", "png", "webp", "avif", "gif", "heic"],
        // As large as the photos that the admin sends itself.
        transformation: [{ width: 2400, height: 2400, crop: "limit" }],
        timeout: 60_000
      })
      .catch((error: unknown) => {
        throw isAboutThePhoto(error) ? new ApiError(422, "This photo could not be fetched from the old shop") : new ApiError(503, "The photo service does not answer right now");
      });
    sendSuccess(res, 201, "Photo copied", answerOf(photo));
  } catch (error) {
    next(error);
  }
};
