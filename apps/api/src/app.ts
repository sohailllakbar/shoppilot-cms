import express from "express";
import { env } from "./config/env.js";
import { isShopOrigin } from "./services/ownAddress.service.js";
import { isAllowedOrigin } from "./utils/allowed-origin.js";
import { compressJson } from "./middleware/compress-json.middleware.js";
import { errorMiddleware } from "./middleware/error.middleware.js";
import { createPublicCache } from "./middleware/public-cache.middleware.js";
import { readTrustProxy, securityHeaders } from "./middleware/security.middleware.js";
import { refuseTooManyValues } from "./middleware/message-size.middleware.js";
import { notFoundMiddleware } from "./middleware/not-found.middleware.js";
import { shopperLanguage } from "./middleware/shopper-language.middleware.js";
import { tenantContextMiddleware } from "./middleware/tenant-context.middleware.js";
import { analyticsRoutes } from "./routes/analytics.routes.js";
import { announcementBarRoutes } from "./routes/announcementBar.routes.js";
import { authRouter } from "./routes/auth.routes.js";
import { articleRoutes } from "./routes/article.routes.js";
import { earningsRoutes } from "./routes/earnings.routes.js";
import { bannerRoutes } from "./routes/banner.routes.js";
import { cardMessageRoutes, cardPaymentRoutes } from "./routes/cardPayment.routes.js";
import { cartRoutes } from "./routes/cart.routes.js";
import { categoryRouter } from "./routes/category.routes.js";
import { checkoutRoutes } from "./routes/checkout.routes.js";
import { collectionRoutes } from "./routes/collection.routes.js";
import { contactRoutes } from "./routes/contact.routes.js";
import { couponRoutes } from "./routes/coupon.routes.js";
import { giftCardRoutes } from "./routes/giftCard.routes.js";
import { saleRoutes } from "./routes/sale.routes.js";
import { offerRoutes } from "./routes/offer.routes.js";
import { designRoutes } from "./routes/design.routes.js";
import { finderRoutes } from "./routes/finder.routes.js";
import { dayMessageRoutes } from "./routes/dayMessage.routes.js";
import { leftBagRoutes } from "./routes/leftBag.routes.js";
import { customerRoutes } from "./routes/customer.routes.js";
import { faqRoutes } from "./routes/faq.routes.js";
import { healthRouter } from "./routes/health.routes.js";
import { heroSectionRoutes } from "./routes/heroSection.routes.js";
import { inventoryRoutes } from "./routes/inventory.routes.js";
import { invoiceRoutes } from "./routes/invoice.routes.js";
import { newsletterRoutes } from "./routes/newsletter.routes.js";
import { navigationRoutes } from "./routes/navigation.routes.js";
import { notificationRoutes } from "./routes/notification.routes.js";
import { pushRoutes } from "./routes/push.routes.js";
import { orderRoutes } from "./routes/order.routes.js";
import { pageSectionRoutes } from "./routes/pageSection.routes.js";
import { pageRoutes } from "./routes/page.routes.js";
import { paymentRoutes } from "./routes/payment.routes.js";
import { productRouter } from "./routes/product.routes.js";
import { productAttributeRoutes } from "./routes/productAttribute.routes.js";
import { reviewRoutes } from "./routes/review.routes.js";
import { returnRoutes } from "./routes/return.routes.js";
import { stockRequestRoutes } from "./routes/stockRequest.routes.js";
import { searchRoutes } from "./routes/search.routes.js";
import { seoRoutes } from "./routes/seo.routes.js";
import { settingsRoutes } from "./routes/settings.routes.js";
import { shippingRoutes } from "./routes/shipping.routes.js";
import { storeRoutes } from "./routes/store.routes.js";
import { teamRoutes } from "./routes/team.routes.js";
import { ownAddressRoutes } from "./routes/ownAddress.routes.js";
import { shopFilesRoutes } from "./routes/shopFiles.routes.js";
import { taxRoutes } from "./routes/tax.routes.js";
import { translationRoutes } from "./routes/translation.routes.js";
import { uploadRouter } from "./routes/upload.routes.js";
import { wishlistRoutes } from "./routes/wishlist.routes.js";

export const createApp = () => {
  const app = express();
  app.disable("x-powered-by");
  // Behind a proxy or load balancer the client IP (used by rate limiting) comes from X-Forwarded-For.
  app.set("trust proxy", readTrustProxy(process.env.TRUST_PROXY));
  app.use(securityHeaders);

  app.use((req, res, next) => {
    const requestOrigin = req.headers.origin;

    if (requestOrigin && (isAllowedOrigin(requestOrigin, env.corsOrigins) || isShopOrigin(requestOrigin))) {
      res.header("Access-Control-Allow-Origin", requestOrigin);
      res.header("Vary", "Origin");
    }

    res.header("Access-Control-Allow-Methods", "GET,POST,PATCH,PUT,DELETE,OPTIONS");
    // x-store-slug is required now that the storefront is a browser-only SPA:
    // every tenant-scoped request is a real cross-origin fetch (previously most
    // ran server-side in Next.js Server Components, which never triggered a
    // browser CORS preflight for this custom header).
    res.header("Access-Control-Allow-Headers", "Content-Type,Authorization,x-store-slug");
    // How long a browser remembers this answer. Without it, it asks again every five seconds.
    res.header("Access-Control-Max-Age", "7200");

    if (req.method === "OPTIONS") {
      res.sendStatus(204);
      return;
    }

    next();
  });

  app.use(compressJson);
  // Tests change what the services answer between requests, so they read it fresh.
  if (env.nodeEnv !== "test") app.use(createPublicCache());
  // Before the reading of JSON: the signature of a card company is for the letters exactly as they came.
  app.use("/api/card-payments/messages", cardMessageRoutes);
  app.use(express.json({ limit: "1mb" }));
  app.use(refuseTooManyValues);
  app.use(tenantContextMiddleware);
  app.use(shopperLanguage);

  app.use("/api/analytics", analyticsRoutes);
  app.use("/api/cms/announcement-bar", announcementBarRoutes);
  app.use("/api/cms", heroSectionRoutes);
  app.use("/api/auth", authRouter);
  app.use("/api/articles", articleRoutes);
  app.use("/api/earnings", earningsRoutes);
  app.use("/api/banners", bannerRoutes);
  app.use("/api/card-payments", cardPaymentRoutes);
  app.use("/api/cart", cartRoutes);
  app.use("/api/categories", categoryRouter);
  app.use("/api/checkout", checkoutRoutes);
  app.use("/api/collections", collectionRoutes);
  app.use("/api/contact", contactRoutes);
  app.use("/api/coupons", couponRoutes);
  app.use("/api/gift-cards", giftCardRoutes);
  app.use("/api/sales", saleRoutes);
  app.use("/api/offers", offerRoutes);
  app.use("/api/left-bags", leftBagRoutes);
  app.use("/api/day-messages", dayMessageRoutes);
  app.use("/api/finder", finderRoutes);
  app.use("/api/designs", designRoutes);
  app.use("/api/files", shopFilesRoutes);
  app.use("/api/own-address", ownAddressRoutes);
  app.use("/api/customers", customerRoutes);
  app.use("/api/faqs", faqRoutes);
  app.use("/api/inventory", inventoryRoutes);
  app.use("/api/invoices", invoiceRoutes);
  app.use("/api/newsletter", newsletterRoutes);
  app.use("/api/navigation", navigationRoutes);
  app.use("/api/notifications", notificationRoutes);
  app.use("/api/push", pushRoutes);
  app.use("/api/orders", orderRoutes);
  app.use("/api/page-sections", pageSectionRoutes);
  app.use("/api/pages", pageRoutes);
  app.use("/api/payments", paymentRoutes);
  app.use("/api/products", productRouter);
  app.use("/api/product-attributes", productAttributeRoutes);
  app.use("/api/reviews", reviewRoutes);
  app.use("/api/returns", returnRoutes);
  app.use("/api/stock-requests", stockRequestRoutes);
  app.use("/api/search", searchRoutes);
  app.use("/api/seo", seoRoutes);
  app.use("/api/settings", settingsRoutes);
  app.use("/api/shipping", shippingRoutes);
  app.use("/api/stores", storeRoutes);
  app.use("/api/team", teamRoutes);
  app.use("/api/tax", taxRoutes);
  app.use("/api/translations", translationRoutes);
  app.use("/api/uploads", uploadRouter);
  app.use("/api/wishlist", wishlistRoutes);
  app.use("/health", healthRouter);

  app.use(notFoundMiddleware);
  app.use(errorMiddleware);

  return app;
};
