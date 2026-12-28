import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import type { Types } from "mongoose";
import { tenantContextStorage } from "../context/tenant-context.js";
import { AnnouncementItemModel, AnnouncementBarSettingsModel } from "../models/announcementBar.model.js";
import { ContactMessageModel } from "../models/contactMessage.model.js";
import { CouponModel } from "../models/coupon.model.js";
import { FAQModel } from "../models/faq.model.js";
import { OrderModel, type orderStatuses } from "../models/order.model.js";
import { PaymentTransactionModel } from "../models/paymentTransaction.model.js";
import type { ProductModel } from "../models/product.model.js";
import { ReviewModel } from "../models/review.model.js";
import { SettingsModel, type StoreTypeId } from "../models/settings.model.js";
import { StockRequestModel } from "../models/stockRequest.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { createOffer } from "../services/offer.service.js";
import { createSale } from "../services/sale.service.js";
import { fillShop } from "../services/shopKit.service.js";
import { tenantScopedModels } from "../services/tenant-data.registry.js";
import { shopKits, type ShopKit } from "../shopKits/index.js";
import { slugify } from "../shopKits/parts.js";
import { forDemo } from "../shopKits/records.js";
import { phoneKey } from "../utils/stock-request.js";
import { createOfferSchema } from "../validations/offer.validation.js";
import { createSaleSchema } from "../validations/sale.validation.js";

type OrderStatus = (typeof orderStatuses)[number];

const day = 24 * 60 * 60 * 1000;

/** The same "chance" every time, so every demo shop has the same good numbers. */
let seed = 7;
const chance = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const pick = <T>(list: readonly T[]) => list[Math.floor(chance() * list.length)]!;

/**
 * Takes away a demo shop and everything in it. False when there is none. Only a shop with the isDemo mark,
 * which nothing but makeDemoShop sets, can ever be removed here.
 */
export const removeDemoShop = async (slug: string) => {
  const store = await StoreModel.findOne({ slug });
  if (!store) return false;
  if (!store.isDemo) throw new Error(`"${store.name}" (${slug}) is a real shop, not a demo. Nothing was changed. Choose another address, for example: --slug demo-2`);
  await Promise.all(tenantScopedModels.map((model) => model.collection.deleteMany({ storeId: store._id })));
  await StoreModel.deleteOne({ _id: store._id, isDemo: true });
  return true;
};

/** Common to all demo shops. Names, numbers and orders are made up. */
const people = ["Ayesha Khan", "Bilal Ahmed", "Hira Malik", "Usman Tariq", "Maryam Iqbal", "Zain Abbas", "Sadia Noor", "Hamza Sheikh", "Fatima Raza", "Imran Yousaf", "Noor Fatima", "Ali Haider"];
const cities = ["Lahore", "Karachi", "Islamabad", "Rawalpindi", "Faisalabad", "Multan"];
const freeFrom = 5000;

/** The bar at the top says what only a demo may say. */
export const barMessages = (kit: ShopKit) => [
  { text: "This is a demo shop. Nothing here is really sold.", isHighlighted: true },
  { text: `Free delivery over Rs ${freeFrom.toLocaleString("en")}` },
  { text: `Up to ${kit.demo.sale.percent}% off this week`, href: `/collections/${kit.demo.sale.collection.slug}` }
];

/** Two months of orders: a few a week in the beginning, one or two a day now. */
const makeOrders = async (ownerId: string, products: Array<InstanceType<typeof ProductModel>>, customers: Array<{ _id: Types.ObjectId; name: string }>) => {
  const now = Date.now();
  const orders = [];
  const payments = [];

  for (let daysAgo = 60; daysAgo >= 0; daysAgo -= 1) {
    const count = daysAgo === 0 ? 2 : chance() < 0.35 + (60 - daysAgo) / 90 ? 1 + Math.floor(chance() * 1.7) : 0;
    for (let n = 0; n < count; n += 1) {
      const createdAt = new Date(now - daysAgo * day - Math.floor((0.2 + chance() * (daysAgo ? 8 : 1)) * 60 * 60 * 1000));
      const items = Array.from({ length: chance() < 0.3 ? 2 : 1 }, () => pick(products))
        .filter((product, index, all) => all.indexOf(product) === index)
        .map((product) => {
          const variant = product.variants.length ? pick(product.variants) : null;
          return {
            product: product._id,
            name: product.name,
            image: product.images[0] ?? "",
            price: product.price,
            quantity: 1,
            total: product.price,
            selectedOptions: variant?.optionValues ?? [],
            variantId: variant?.id ?? "",
            variantTitle: variant?.title ?? "",
            sku: variant?.sku || product.sku
          };
        });
      const subtotal = items.reduce((sum, item) => sum + item.total, 0);
      const deliveryFee = subtotal >= freeFrom ? 0 : 250;
      const status: OrderStatus = daysAgo === 0 ? "pending" : daysAgo <= 1 ? "confirmed" : daysAgo <= 2 ? "processing" : daysAgo <= 5 ? "shipped" : chance() < 0.07 ? "cancelled" : "delivered";
      const steps: OrderStatus[] = status === "cancelled" ? ["pending", "cancelled"] : (["pending", "confirmed", "processing", "shipped", "delivered"] as const).slice(0, ["pending", "confirmed", "processing", "shipped", "delivered"].indexOf(status) + 1);
      const person = pick(people);
      const customer = customers.find((item) => item.name === person);
      // The courier brings the money of the last days a little later.
      const isPaid = status === "delivered" && daysAgo > 9;
      const order: InstanceType<typeof OrderModel> = new OrderModel({
        customer: customer?._id ?? null,
        isGuest: !customer,
        customerName: person,
        customerEmail: `${slugify(person)}@example.com`,
        customerPhone: `0300 000${String(people.indexOf(person) + 10).padStart(4, "0")}`,
        shippingAddress: `House ${1 + Math.floor(chance() * 90)}, Street ${1 + Math.floor(chance() * 20)}, ${pick(cities)}`,
        items,
        subtotal,
        deliveryFee,
        totalAmount: subtotal + deliveryFee,
        paymentMethod: "cash_on_delivery",
        paymentStatus: isPaid ? "paid" : "unpaid",
        status,
        statusHistory: steps.map((step, index) => ({ status: step, at: new Date(Math.min(now, createdAt.getTime() + index * 0.9 * day)) })),
        ...(status === "shipped" ? { tracking: { courier: "TCS", number: `DEMO${100000 + orders.length}`, url: "" } } : {}),
        createdAt,
        updatedAt: createdAt
      });
      orders.push(order);
      if (isPaid) {
        const paidAt = new Date(createdAt.getTime() + 5 * day);
        payments.push(
          new PaymentTransactionModel({
            transactionNumber: `PAY-${paidAt.getFullYear()}-${String(payments.length + 1).padStart(6, "0")}`,
            transactionDate: paidAt,
            orderId: order._id,
            customerName: person,
            customerEmail: order.customerEmail,
            customerPhone: order.customerPhone,
            amount: order.totalAmount,
            paymentMethod: "cod",
            paymentProvider: "cod",
            paymentStatus: "paid",
            verifiedAt: paidAt,
            verifiedBy: ownerId,
            createdBy: ownerId,
            updatedBy: ownerId,
            createdAt: paidAt
          })
        );
      }
    }
  }

  await Promise.all([OrderModel.insertMany(orders), PaymentTransactionModel.insertMany(payments)]);
  return orders.length;
};

export const makeDemoShop = async (slug: string, name: string, type: StoreTypeId = "clothes") => {
  if (!(type in shopKits)) throw new Error(`There is no demo for "${type}". Choose one of: ${Object.keys(shopKits).join(", ")}`);
  const kit = forDemo(shopKits[type]);
  const { sale, reviews, newReview, messages, faqs, soldOut } = kit.demo;
  const store = await StoreModel.create({ slug, name, plan: "pro", status: "active", isDemo: true });
  const password = randomBytes(9).toString("base64url");

  return tenantContextStorage.run({ storeId: store.id, role: null, userId: null, isPlatformAdmin: false }, async () => {
    const owner = await UserModel.create({ name: "Demo Owner", email: `owner@${slug}.example.com`, password, role: "store_admin", staffTier: "owner", storeId: store._id });
    const by = { createdBy: owner._id, updatedBy: owner._id };
    const nobodysPassword = await bcrypt.hash(randomBytes(24).toString("hex"), 10);
    const mail = (person: string) => `${slugify(person)}@example.com`;

    const [{ products, collections, idOf }, customers] = await Promise.all([
      fillShop(kit, { ownerId: owner.id, sku: "DEMO", minutesApart: 2 * 24 * 60, sale: sale.collection }),
      UserModel.insertMany(people.slice(0, 7).map((person, index) => ({ name: person, email: mail(person), password: nobodysPassword, role: "customer", storeId: store._id, createdAt: new Date(Date.now() - (55 - index * 8) * day) })))
    ]);

    const [orders] = await Promise.all([
      makeOrders(owner.id, products, customers),
      SettingsModel.updateOne({}, { storeName: name, metaTitle: name, storeEmail: `hello@${slug}.example.com`, supportEmail: `hello@${slug}.example.com`, ogImage: kit.categories[0]!.image, deliveryFee: 250, freeDeliveryThreshold: freeFrom, returnDays: 7, giftsEnabled: true, giftWrapEnabled: true, giftWrapPrice: 200, giftWrapText: "A box with a ribbon" }),
      AnnouncementItemModel.create(barMessages(kit).map((item, sortOrder) => ({ ...item, sortOrder, ...by }))),
      AnnouncementBarSettingsModel.findOneAndUpdate({}, { barStyle: "fade_rotator", backgroundColor: kit.colours.primary }, { upsert: true, setDefaultsOnInsert: true }),
      ReviewModel.create(
        [...reviews, newReview].map(([product, rating, title, comment], index, all) => {
          const person = people[index % people.length]!;
          const isNew = index === all.length - 1;
          return { product: idOf(product), customerName: person, customerEmail: mail(person), rating, title, comment, status: isNew ? ("pending" as const) : ("approved" as const), isFeatured: rating === 5 && index < 14 && !isNew, createdAt: new Date(Date.now() - (all.length - index) * 3 * day) };
        })
      ),
      FAQModel.create(faqs.map(([question, answer, category], index) => ({ question, answer, category, slug: slugify(question), sortOrder: kit.faqs.length + index, ...by }))),
      CouponModel.create({ code: "WELCOME10", title: "10% for the first order", discountType: "percentage", discountValue: 10, minimumOrderAmount: 3000 }),
      ContactMessageModel.create(messages.map(([subject, message], index) => ({ name: people[index + 8]!, email: mail(people[index + 8]!), subject, message, source: "website_contact_form" as const, createdAt: new Date(Date.now() - (index + 1) * 5 * 60 * 60 * 1000) }))),
      StockRequestModel.create(["Hira Malik", "Sadia Noor"].map((person, index) => ({ product: idOf(soldOut), productName: soldOut, name: person, phone: `0300 000${50 + index}00`, phoneKey: phoneKey(`0300 000${50 + index}00`) })))
    ]);

    // Last, so that the old orders keep the normal prices.
    const saleEnd = new Date(Date.now() + 5 * day).toISOString().slice(0, 10);
    await createSale(createSaleSchema.parse({ body: { name: sale.name, percent: sale.percent, scope: "collection", target: collections.at(-1)!.id, endDate: saleEnd, isActive: true } }).body);

    // Two products that belong together, for a little less. Both have to be there.
    const first = kit.products.find((product) => product.name !== soldOut && product.goesWith?.some((mate) => mate !== soldOut))!;
    const mate = first.goesWith!.find((each) => each !== soldOut)!;
    await createOffer(createOfferSchema.parse({ body: { kind: "set", name: "Better together", products: [first.name, mate].map((each) => String(idOf(each))), percent: 10 } }).body);

    return { email: owner.email, password, products: products.length, orders };
  });
};
