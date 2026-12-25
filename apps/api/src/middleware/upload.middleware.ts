import type { RequestHandler } from "express";
import multer from "multer";
import { ApiError } from "../utils/api-error.js";

const allowedMimeTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const maxImageSizeInBytes = 5 * 1024 * 1024;

const startsWith = (file: Buffer, bytes: number[], at = 0) => bytes.every((byte, index) => file[at + index] === byte);

/** The type a browser sends is only a claim. The first bytes of the file are not. */
export const isRealImage = (file: Buffer) =>
  startsWith(file, [0xff, 0xd8, 0xff]) ||
  startsWith(file, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) ||
  (startsWith(file, [0x52, 0x49, 0x46, 0x46]) && startsWith(file, [0x57, 0x45, 0x42, 0x50], 8));

export const requireRealImage: RequestHandler = (req, _res, next) => {
  next(req.file && !isRealImage(req.file.buffer) ? new ApiError(400, "This file is not a real JPG, PNG or WEBP photo") : undefined);
};

export const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: maxImageSizeInBytes
  },
  fileFilter: (_req, file, callback) => {
    if (!allowedMimeTypes.includes(file.mimetype)) {
      callback(new ApiError(400, "Only JPG, JPEG, PNG, and WEBP images are allowed"));
      return;
    }

    callback(null, true);
  }
});
