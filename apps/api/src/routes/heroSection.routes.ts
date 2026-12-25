import { Router } from "express";
import { getHeroSectionController, getPublicHeroSectionController, updateHeroSectionController } from "../controllers/heroSection.controller.js";
import {
  discardTextOverImageDraftController,
  listTextOverImageVersionsController,
  restoreTextOverImageVersionController,
  getTextOverImageController,
  listSiteImagesController,
  publishTextOverImageController,
  saveTextOverImageDraftController
} from "../controllers/heroTextOverImage.controller.js";
import {
  discardSplitDraftController,
  getSplitController,
  listSplitVersionsController,
  publishSplitController,
  restoreSplitVersionController,
  saveSplitDraftController
} from "../controllers/heroSplit.controller.js";
import {
  discardBannerDraftController,
  getBannerController,
  listBannerVersionsController,
  publishBannerController,
  restoreBannerVersionController,
  saveBannerDraftController
} from "../controllers/heroBanner.controller.js";
import {
  discardSliderDraftController,
  getSliderController,
  listSliderVersionsController,
  publishSliderController,
  restoreSliderVersionController,
  saveSliderDraftController
} from "../controllers/heroSlider.controller.js";
import {
  discardSliderDraftSchema,
  publishSliderSchema,
  restoreSliderVersionSchema,
  saveSliderDraftSchema,
  sliderHistorySchema,
  sliderParamsSchema
} from "../validations/heroSlider.validation.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { requirePermission } from "../middleware/permission.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { heroSectionParamsSchema, updateHeroSectionSchema } from "../validations/heroSection.validation.js";
import {
  bannerHistorySchema,
  bannerParamsSchema,
  discardBannerDraftSchema,
  publishBannerSchema,
  restoreBannerVersionSchema,
  saveBannerDraftSchema
} from "../validations/heroBanner.validation.js";
import {
  discardSplitDraftSchema,
  publishSplitSchema,
  restoreSplitVersionSchema,
  saveSplitDraftSchema,
  splitHistorySchema,
  splitParamsSchema
} from "../validations/heroSplit.validation.js";
import {
  discardTextOverImageDraftSchema,
  restoreTextOverImageVersionSchema,
  textOverImageHistorySchema,
  publishTextOverImageSchema,
  saveTextOverImageDraftSchema,
  textOverImageParamsSchema
} from "../validations/heroTextOverImage.validation.js";

const adminOnly = [authenticate, authorizeRoles("super_admin", "store_admin")];
const canView = [...adminOnly, requirePermission("websiteBuilder", "view")];
const canManage = [...adminOnly, requirePermission("websiteBuilder", "manage")];

export const heroSectionRoutes = Router();

heroSectionRoutes.get("/public/pages/:pageKey/sections/hero", validate(heroSectionParamsSchema), getPublicHeroSectionController);
heroSectionRoutes.get("/pages/:pageKey/sections/hero", ...canView, validate(heroSectionParamsSchema), getHeroSectionController);
heroSectionRoutes.patch("/pages/:pageKey/sections/hero", ...canManage, validate(updateHeroSectionSchema), updateHeroSectionController);

// Text Over Image layout: separate draft and published copies. Only the
// publish route can change what the public endpoint above serves.
heroSectionRoutes.get("/pages/:pageKey/sections/hero/text-over-image", ...canView, validate(textOverImageParamsSchema), getTextOverImageController);
heroSectionRoutes.put("/pages/:pageKey/sections/hero/text-over-image/draft", ...canManage, validate(saveTextOverImageDraftSchema), saveTextOverImageDraftController);
heroSectionRoutes.post("/pages/:pageKey/sections/hero/text-over-image/publish", ...canManage, validate(publishTextOverImageSchema), publishTextOverImageController);
heroSectionRoutes.get("/pages/:pageKey/sections/hero/text-over-image/history", ...canView, validate(textOverImageHistorySchema), listTextOverImageVersionsController);
heroSectionRoutes.post("/pages/:pageKey/sections/hero/text-over-image/history/:versionId/restore", ...canManage, validate(restoreTextOverImageVersionSchema), restoreTextOverImageVersionController);
heroSectionRoutes.post("/pages/:pageKey/sections/hero/text-over-image/discard-draft", ...canManage, validate(discardTextOverImageDraftSchema), discardTextOverImageDraftController);

// Split layout: the same draft/published split. As above, only the publish
// route can change what the public endpoint serves.
heroSectionRoutes.get("/pages/:pageKey/sections/hero/split", ...canView, validate(splitParamsSchema), getSplitController);
heroSectionRoutes.put("/pages/:pageKey/sections/hero/split/draft", ...canManage, validate(saveSplitDraftSchema), saveSplitDraftController);
heroSectionRoutes.post("/pages/:pageKey/sections/hero/split/publish", ...canManage, validate(publishSplitSchema), publishSplitController);
heroSectionRoutes.get("/pages/:pageKey/sections/hero/split/history", ...canView, validate(splitHistorySchema), listSplitVersionsController);
heroSectionRoutes.post("/pages/:pageKey/sections/hero/split/history/:versionId/restore", ...canManage, validate(restoreSplitVersionSchema), restoreSplitVersionController);
heroSectionRoutes.post("/pages/:pageKey/sections/hero/split/discard-draft", ...canManage, validate(discardSplitDraftSchema), discardSplitDraftController);

// Full Banner layout: the same draft/published split again.
heroSectionRoutes.get("/pages/:pageKey/sections/hero/banner", ...canView, validate(bannerParamsSchema), getBannerController);
heroSectionRoutes.put("/pages/:pageKey/sections/hero/banner/draft", ...canManage, validate(saveBannerDraftSchema), saveBannerDraftController);
heroSectionRoutes.post("/pages/:pageKey/sections/hero/banner/publish", ...canManage, validate(publishBannerSchema), publishBannerController);
heroSectionRoutes.get("/pages/:pageKey/sections/hero/banner/history", ...canView, validate(bannerHistorySchema), listBannerVersionsController);
heroSectionRoutes.post("/pages/:pageKey/sections/hero/banner/history/:versionId/restore", ...canManage, validate(restoreBannerVersionSchema), restoreBannerVersionController);
heroSectionRoutes.post("/pages/:pageKey/sections/hero/banner/discard-draft", ...canManage, validate(discardBannerDraftSchema), discardBannerDraftController);

// Banner Slider layout.
heroSectionRoutes.get("/pages/:pageKey/sections/hero/slider", ...canView, validate(sliderParamsSchema), getSliderController);
heroSectionRoutes.put("/pages/:pageKey/sections/hero/slider/draft", ...canManage, validate(saveSliderDraftSchema), saveSliderDraftController);
heroSectionRoutes.post("/pages/:pageKey/sections/hero/slider/publish", ...canManage, validate(publishSliderSchema), publishSliderController);
heroSectionRoutes.get("/pages/:pageKey/sections/hero/slider/history", ...canView, validate(sliderHistorySchema), listSliderVersionsController);
heroSectionRoutes.post("/pages/:pageKey/sections/hero/slider/history/:versionId/restore", ...canManage, validate(restoreSliderVersionSchema), restoreSliderVersionController);
heroSectionRoutes.post("/pages/:pageKey/sections/hero/slider/discard-draft", ...canManage, validate(discardSliderDraftSchema), discardSliderDraftController);

// Images this store's own records already use, for the editor's image picker.
heroSectionRoutes.get("/media/site-images", ...canView, listSiteImagesController);
