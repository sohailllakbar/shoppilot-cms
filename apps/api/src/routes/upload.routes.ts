import { Router } from "express";
import { uploadImageController } from "../controllers/upload.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { imageUpload } from "../middleware/upload.middleware.js";

export const uploadRouter = Router();

// Only the admin app uploads through here, and every upload is billed to the
// platform's Cloudinary account, so the caller must be a signed-in store admin.
// Authentication runs before multer so an anonymous request is turned away
// before its file is read into memory.
uploadRouter.post("/image", authenticate, authorizeRoles("super_admin", "store_admin"), imageUpload.single("image"), uploadImageController);
