import { Readable } from "node:stream";
import type { RequestHandler } from "express";
import type { UploadApiResponse } from "cloudinary";
import { cloudinary, isCloudinaryConfigured } from "../config/cloudinary.js";
import { ApiError } from "../utils/api-error.js";
import { sendError, sendSuccess } from "../utils/api-response.js";

const uploadImageBuffer = (fileBuffer: Buffer) => {
  return new Promise<UploadApiResponse>((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: "shoppilot/uploads",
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

    const uploadedImage = await uploadImageBuffer(req.file.buffer);

    sendSuccess(res, 201, "Image uploaded successfully", {
      url: uploadedImage.secure_url,
      publicId: uploadedImage.public_id
    });
  } catch (error) {
    next(error instanceof ApiError ? error : new ApiError(502, "Image upload failed"));
  }
};
