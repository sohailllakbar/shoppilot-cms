import { Router } from "express";
import { copyImageController, uploadImageController } from "../controllers/upload.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
import { rateLimit } from "../middleware/security.middleware.js";
import { imageUpload, requireRealImage } from "../middleware/upload.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { copyImageSchema } from "../validations/upload.validation.js";

export const uploadRouter = Router();

// Only the admin app uploads through here, and every upload is billed to the
// platform's Cloudinary account, so the caller must be somebody who may change
// products or pages, which a viewer or an order packer may not.
// Authentication runs before multer so an anonymous request is turned away
// before its file is read into memory.
uploadRouter.post("/image", authenticate, authorizeRoles("super_admin", "store_admin"), requirePermission("products", "manage"), rateLimit({ limit: 200, windowMs: 10 * 60 * 1000 }), imageUpload.single("image"), requireRealImage, uploadImageController);
// A shop that moves in brings a few hundred products with some photos each, so there is more room here.
uploadRouter.post("/copy", authenticate, authorizeRoles("super_admin", "store_admin"), requirePermission("products", "manage"), rateLimit({ limit: 1500, windowMs: 10 * 60 * 1000 }), validate(copyImageSchema), copyImageController);
