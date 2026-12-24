import { Readable } from "node:stream";
import type { RequestHandler } from "express";
import type { UploadApiResponse } from "cloudinary";
import { cloudinary, isCloudinaryConfigured } from "../config/cloudinary.js";
import { ApiError } from "../utils/api-error.js";
import { sendError, sendSuccess } from "../utils/api-response.js";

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

    sendSuccess(res, 201, "Image uploaded successfully", {
      url: uploadedImage.secure_url,
      publicId: uploadedImage.public_id,
      // Cloudinary reports the stored size; callers that need to lay an image
      // out before it has loaded (the hero builder) use it instead of
      // downloading the file back just to measure it.
      width: uploadedImage.width,
      height: uploadedImage.height
    });
  } catch (error) {
    next(error instanceof ApiError ? error : new ApiError(502, "Image upload failed"));
  }
};
