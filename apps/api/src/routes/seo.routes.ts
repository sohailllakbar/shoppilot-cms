import { Router } from "express";
import { z } from "zod";
import { getProductFeedController, getSeoPageController, getSitemapController } from "../controllers/seo.controller.js";
import { optionalAuthenticate } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";

const seoPageSchema = z.object({ query: z.object({ path: z.string().startsWith("/", "Path must start with /").max(300) }) });

// Public: the storefront's web server reads these to describe each page to search engines and link
// previews. They hold only what the page itself shows.
export const seoRoutes = Router();

// The admin asks it whether a link of the signed-in owner leads anywhere, so it has to be their own store.
seoRoutes.get("/page", optionalAuthenticate, validate(seoPageSchema), getSeoPageController);
seoRoutes.get("/product-feed", getProductFeedController);
seoRoutes.get("/sitemap", getSitemapController);
