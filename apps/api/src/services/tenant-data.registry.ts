import type { Model } from "mongoose";
import { AdminSessionModel } from "../models/adminSession.model.js";
import { AnnouncementBarSettingsModel, AnnouncementItemModel } from "../models/announcementBar.model.js";
import { ArticleModel } from "../models/article.model.js";
import { ExpenseModel } from "../models/expense.model.js";
import { BannerModel } from "../models/banner.model.js";
import { CartModel } from "../models/cart.model.js";
import { CategoryModel } from "../models/category.model.js";
import { CollectionModel } from "../models/collection.model.js";
import { ContactMessageModel } from "../models/contactMessage.model.js";
import { CouponModel } from "../models/coupon.model.js";
import { CustomerProfileModel } from "../models/customerProfile.model.js";
import { DesignBackupModel } from "../models/designBackup.model.js";
import { FAQModel } from "../models/faq.model.js";
import { FinderModel } from "../models/finder.model.js";
import { GiftCardModel } from "../models/giftCard.model.js";
import { HeroSectionModel } from "../models/heroSection.model.js";
import { InventoryModel } from "../models/inventory.model.js";
import { InventoryHistoryModel } from "../models/inventoryHistory.model.js";
import { InvoiceModel } from "../models/invoice.model.js";
import { InvoiceHistoryModel } from "../models/invoiceHistory.model.js";
import { NavigationItemModel } from "../models/navigation.model.js";
import { NewsletterSubscriberModel } from "../models/newsletter.model.js";
import { NotificationModel } from "../models/notification.model.js";
import { OfferModel } from "../models/offer.model.js";
import { OrderModel } from "../models/order.model.js";
import { PageModel } from "../models/page.model.js";
import { PageSectionModel } from "../models/pageSection.model.js";
import { PaymentAccountModel } from "../models/paymentAccount.model.js";
import { PaymentHistoryModel } from "../models/paymentHistory.model.js";
import { PaymentTransactionModel } from "../models/paymentTransaction.model.js";
import { PayPageModel } from "../models/payPage.model.js";
import { ProductModel } from "../models/product.model.js";
import { AttributeGroupModel, AttributeDefinitionModel } from "../models/productAttribute.model.js";
import { PushDeviceModel } from "../models/pushDevice.model.js";
import { ReturnRequestModel } from "../models/returnRequest.model.js";
import { ReturnRequestHistoryModel } from "../models/returnRequestHistory.model.js";
import { ReviewModel } from "../models/review.model.js";
import { SaleModel } from "../models/sale.model.js";
import { SettingsModel } from "../models/settings.model.js";
import { ShippingZoneModel } from "../models/shippingZone.model.js";
import { StockRequestModel } from "../models/stockRequest.model.js";
import { TaxCalculationLogModel } from "../models/taxCalculationLog.model.js";
import { TaxRuleModel } from "../models/taxRule.model.js";
import { TranslationModel } from "../models/translation.model.js";
import { UserModel } from "../models/user.model.js";
import { WishlistModel } from "../models/wishlist.model.js";

/**
 * Every Mongoose model that carries a `storeId` and registers `tenantScopePlugin`
 * (see plugins/tenant-scope.plugin.ts). This is the single place that has to
 * know about all of them — used to sweep a store's data on deletion. Kept as
 * one explicit, reviewable list rather than derived by reflection so a new
 * tenant-scoped model only gets included once someone adds it here on purpose.
 *
 * When you add a new model that calls `schema.plugin(tenantScopePlugin)`, add
 * it to this list too.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- heterogeneous document shapes; only .deleteMany() is ever called against these.
export const tenantScopedModels: Model<any>[] = [
  AdminSessionModel,
  AnnouncementBarSettingsModel,
  AnnouncementItemModel,
  ArticleModel,
  BannerModel,
  CartModel,
  CategoryModel,
  CollectionModel,
  ContactMessageModel,
  CouponModel,
  CustomerProfileModel,
  DesignBackupModel,
  ExpenseModel,
  FAQModel,
  FinderModel,
  GiftCardModel,
  HeroSectionModel,
  InventoryModel,
  InventoryHistoryModel,
  InvoiceModel,
  InvoiceHistoryModel,
  NavigationItemModel,
  NewsletterSubscriberModel,
  NotificationModel,
  OfferModel,
  OrderModel,
  PageModel,
  PageSectionModel,
  PaymentAccountModel,
  PaymentHistoryModel,
  PaymentTransactionModel,
  PayPageModel,
  ProductModel,
  AttributeGroupModel,
  AttributeDefinitionModel,
  PushDeviceModel,
  ReturnRequestModel,
  ReturnRequestHistoryModel,
  ReviewModel,
  SaleModel,
  SettingsModel,
  ShippingZoneModel,
  StockRequestModel,
  TaxCalculationLogModel,
  TaxRuleModel,
  TranslationModel,
  UserModel,
  WishlistModel
];
