import multer from "multer";
import { ApiError } from "../utils/api-error.js";

const allowedMimeTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const maxImageSizeInBytes = 5 * 1024 * 1024;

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
