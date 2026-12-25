import { Router } from "express";
import { z } from "zod";
import { getSeoPageController, getSitemapController } from "../controllers/seo.controller.js";
import { validate } from "../middleware/validate.middleware.js";

const seoPageSchema = z.object({ query: z.object({ path: z.string().startsWith("/", "Path must start with /").max(300) }) });

// Public: the storefront's web server reads these to describe each page to search engines and link
// previews. They hold only what the page itself shows.
export const seoRoutes = Router();

seoRoutes.get("/page", validate(seoPageSchema), getSeoPageController);
seoRoutes.get("/sitemap", getSitemapController);
