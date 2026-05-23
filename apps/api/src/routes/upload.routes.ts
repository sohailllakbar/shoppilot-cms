import { Router } from "express";
import { uploadImageController } from "../controllers/upload.controller.js";
import { imageUpload } from "../middleware/upload.middleware.js";

export const uploadRouter = Router();

uploadRouter.post("/image", imageUpload.single("image"), uploadImageController);
