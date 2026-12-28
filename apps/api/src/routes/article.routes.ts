import { Router } from "express";
import {
  createArticleController,
  deleteArticleController,
  getArticleController,
  getLiveArticleController,
  listArticlesController,
  updateArticleController
} from "../controllers/article.controller.js";
import { authenticate, optionalAuthenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
import { liveContentOnly, staffOnly } from "../middleware/public-read.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { articleIdSchema, articleSlugSchema, createArticleSchema, listArticlesSchema, updateArticleSchema } from "../validations/article.validation.js";

const canManage = [authenticate, authorizeRoles("super_admin", "store_admin"), requirePermission("websiteBuilder", "manage")];

/** The journal of a shop. Shoppers and staff share the list, and shoppers only get what is out. */
export const articleRoutes = Router();

articleRoutes.get("/", optionalAuthenticate, validate(listArticlesSchema), liveContentOnly({ live: true }), listArticlesController);
articleRoutes.get("/slug/:slug", validate(articleSlugSchema), getLiveArticleController);
articleRoutes.get("/:id", optionalAuthenticate, staffOnly, validate(articleIdSchema), getArticleController);
articleRoutes.post("/", ...canManage, validate(createArticleSchema), createArticleController);
articleRoutes.patch("/:id", ...canManage, validate(updateArticleSchema), updateArticleController);
articleRoutes.delete("/:id", ...canManage, validate(articleIdSchema), deleteArticleController);
