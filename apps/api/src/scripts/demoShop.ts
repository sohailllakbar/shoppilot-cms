import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import type { Types } from "mongoose";
import { tenantContextStorage } from "../context/tenant-context.js";
import { AnnouncementItemModel, AnnouncementBarSettingsModel } from "../models/announcementBar.model.js";
import { CategoryModel } from "../models/category.model.js";
import { CollectionModel } from "../models/collection.model.js";
import { ContactMessageModel } from "../models/contactMessage.model.js";
import { CouponModel } from "../models/coupon.model.js";
import { FAQModel } from "../models/faq.model.js";
import { NavigationItemModel } from "../models/navigation.model.js";
import { OrderModel, type orderStatuses } from "../models/order.model.js";
import { PageModel } from "../models/page.model.js";
import { PageSectionModel } from "../models/pageSection.model.js";
import { PaymentTransactionModel } from "../models/paymentTransaction.model.js";
import { ProductModel } from "../models/product.model.js";
import { ReviewModel } from "../models/review.model.js";
import { SettingsModel } from "../models/settings.model.js";
import { StockRequestModel } from "../models/stockRequest.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { publishTextOverImage } from "../services/heroTextOverImage.service.js";
import { createSale } from "../services/sale.service.js";
import { getStoreSettings } from "../services/settings.service.js";
import { tenantScopedModels } from "../services/tenant-data.registry.js";
import { phoneKey } from "../utils/stock-request.js";
import type { HeroConfigInput } from "../validations/heroTextOverImage.validation.js";
import { createSaleSchema } from "../validations/sale.validation.js";
import * as content from "./demoShopContent.js";

type OrderStatus = (typeof orderStatuses)[number];
type By = { createdBy: Types.ObjectId; updatedBy: Types.ObjectId };

const day = 24 * 60 * 60 * 1000;
const slugify = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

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

export const productFields = (product: content.DemoProduct, index: number) => {
  const choicesOf = (names: string[]) => names.map((name, order) => ({ id: slugify(name), label: name, value: slugify(name), order }));
  const options = [
    ...(product.sizes ? [{ id: "size", name: "Size", key: "size", type: "button" as const, order: 0, choices: choicesOf(product.sizes) }] : []),
    ...(product.colors ? [{ id: "color", name: "Colour", key: "color", type: "color" as const, order: 1, choices: choicesOf(product.colors.map(([name]) => name)).map((choice, order) => ({ ...choice, colorHex: product.colors![order]![1] })) }] : [])
  ];
  const each = product.stock ?? 6;
  const combinations = options.reduce<Array<Array<{ optionId: string; optionLabel: string; valueId: string; valueLabel: string }>>>(
    (made, option) => made.flatMap((values) => option.choices.map((choice) => [...values, { optionId: option.id, optionLabel: option.name, valueId: choice.id, valueLabel: choice.label }])),
    [[]]
  );
  const variants = options.length
    ? combinations.map((optionValues, position) => ({
        id: optionValues.map((value) => value.valueId).join("-"),
        title: optionValues.map((value) => value.valueLabel).join(" / "),
        optionSignature: optionValues.map((value) => `${value.optionId}:${value.valueId}`).sort().join("|"),
        optionValues,
        sku: `DEMO-${index + 1}-${position + 1}`,
        // The largest size is often gone first.
        stock: position === combinations.length - 1 && index % 3 === 0 ? 0 : each
      }))
    : [];
  const sentences = product.text.split("\n\n");

  return {
    name: product.name,
    slug: slugify(product.name),
    price: product.price,
    images: product.images,
    shortDescription: product.short,
    description: sentences.join("\n\n"),
    tags: product.tags,
    sku: `DEMO-${index + 1}`,
    isFeatured: product.featured === true,
    saleLabel: product.label ?? "",
    options,
    variants,
    sizes: product.sizes ?? [],
    colors: product.colors?.map(([name]) => name) ?? [],
    stock: variants.length ? variants.reduce((sum, variant) => sum + variant.stock, 0) : each
  };
};

export const heroConfig = async () => {
  // The admin's own starting point for a hero. The API itself does not use the shared package.
  const { createDefaultConfig } = (await import(new URL("../../../../packages/shared/src/heroTextOverImage/defaults.ts", import.meta.url).href)) as { createDefaultConfig: () => HeroConfigInput };
  const config = createDefaultConfig();
  config.content = { ...config.content, eyebrow: "Wedding season", heading: "Made for the evenings you remember", description: "Festive sets, silk sarees and fine suits. New pieces every week." };
  const picture = { url: content.hero.image, width: 3626, height: 4533 };
  config.background.images = { desktop: picture, tablet: null, mobile: null };
  config.background.altText = content.hero.alt;
  config.responsive.base = { ...config.responsive.base, imageFocal: { x: 50, y: 22 }, showSecondaryButton: true };
  config.responsive.mobile = { contentPosition: "bottom_left", headingSize: 38, paddingX: 20, paddingY: 32, buttonsLayout: "stacked", buttonsFullWidth: true, imageFocal: { x: 50, y: 30 } };
  config.buttons.primary = { ...config.buttons.primary, label: "Shop the collection", link: { type: "collection", value: "wedding-season", label: "Wedding season" } };
  config.buttons.secondary = { ...config.buttons.secondary, label: "See the sale", link: { type: "collection", value: content.sale.collection.slug, label: content.sale.collection.name } };
  return config;
};

export const homeSections = (idOf: (name: string) => string) => {
  const { image, ratio, points } = content.look;
  const { title, slug } = content.about;
  const need = (label: string, type: "category" | "collection", value: string, picture: string) => ({ label, image: picture, link: { type, value, label } });
  const pictureOf = (key: string) => content.categories.find((category) => category.key === key)?.image ?? image;
  return [
    { type: "promise_line" as const, settings: { items: [{ text: "Free delivery over Rs 5,000", icon: "truck" }, { text: "Pay when it arrives", icon: "cash" }, { text: "Every seam is checked by hand", icon: "shield" }, { text: "A person answers your questions", icon: "chat" }], tone: "soft", speed: "normal" } },
    { type: "category_grid" as const, title: "Shop by category", dataSource: "categories" as const, settings: { desktopColumns: "4", mobileColumns: "2" } },
    { type: "product_grid" as const, title: "New arrivals", dataSource: "latest_products" as const, buttonText: "See everything", buttonLink: "/products", settings: { desktopColumns: "4", mobileColumns: "2" } },
    { type: "shop_look" as const, title: "Shop the look", subtitle: "One evening, from head to toe", image, linkedProducts: points.map((point) => idOf(point.product)), settings: { ratio, points: points.map((point) => ({ ...point, product: idOf(point.product) })) } },
    { type: "product_grid" as const, title: "End of season sale", dataSource: "sale_products" as const, buttonText: "See the sale", buttonLink: `/collections/${content.sale.collection.slug}`, settings: { desktopColumns: "4", mobileColumns: "2" } },
    { type: "need_links" as const, title: "What are you looking for?", settings: { shape: "round", items: [need("For a wedding", "collection", "wedding-season", content.hero.image), need("For the office", "category", "men", pictureOf("men")), need("For every day", "category", "women", pictureOf("women")), need("Shoes to go with it", "category", "shoes-and-bags", pictureOf("shoes"))] } },
    { type: "story" as const, title: "Clothes that you keep", subtitle: "Our story", description: content.about.content.split("\n\n").slice(0, 2).join("\n\n"), image: pictureOf("eastern"), buttonText: "Read more about us", buttonLink: `/pages/${slug}`, settings: { side: "right", tone: "soft", link: { type: "page", value: slug, label: title } } },
    { type: "collection_grid" as const, title: "Collections", dataSource: "collections" as const, settings: { desktopColumns: "4", mobileColumns: "2" } },
    { type: "reviews" as const, title: "What customers say", dataSource: "reviews" as const, settings: {} },
    { type: "newsletter" as const, title: "New pieces, before everybody else", description: "One short email a week. No more.", settings: {} }
  ].map((section, index) => ({ pageKey: "home", ...section, sortOrder: (index + 1) * 10 }));
};

export const barMessages = [
  { text: "This is a demo shop. Nothing here is really sold.", isHighlighted: true },
  { text: "Free delivery over Rs 5,000" },
  { text: `Up to ${content.sale.percent}% off this week`, href: `/collections/${content.sale.collection.slug}` }
];

/** The menu leads straight to what people look for. */
export const menuLinks = [
  { label: "New in", linkType: "custom" as const, linkValue: "/products?sort=newest" },
  ...content.categories.map(({ name }) => ({ label: name, linkType: "category" as const, linkValue: slugify(name) })),
  { label: "Sale", linkType: "collection" as const, linkValue: content.sale.collection.slug },
  { label: content.about.title, linkType: "page" as const, linkValue: content.about.slug, location: "footer" as const }
].map((link, sortOrder) => ({ location: "header" as const, ...link, sortOrder }));

const makeHome = async (by: By, ownerId: string, idOf: (name: string) => string) => {
  await publishTextOverImage("home", await heroConfig(), ownerId);
  await PageSectionModel.create(homeSections(idOf).map((section) => ({ ...section, ...by })));
  await PageModel.create({ ...content.about, status: "published", ...by });
  await NavigationItemModel.create(menuLinks.map((link) => ({ ...link, ...by })));
  await AnnouncementItemModel.create(barMessages.map((item, sortOrder) => ({ ...item, sortOrder, ...by })));
  await AnnouncementBarSettingsModel.findOneAndUpdate({}, { barStyle: "fade_rotator", backgroundColor: "#2a1720" }, { upsert: true, setDefaultsOnInsert: true });
};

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
      const deliveryFee = subtotal >= 5000 ? 0 : 250;
      const status: OrderStatus = daysAgo === 0 ? "pending" : daysAgo <= 1 ? "confirmed" : daysAgo <= 2 ? "processing" : daysAgo <= 5 ? "shipped" : chance() < 0.07 ? "cancelled" : "delivered";
      const steps: OrderStatus[] = status === "cancelled" ? ["pending", "cancelled"] : (["pending", "confirmed", "processing", "shipped", "delivered"] as const).slice(0, ["pending", "confirmed", "processing", "shipped", "delivered"].indexOf(status) + 1);
      const person = pick(content.people);
      const customer = customers.find((item) => item.name === person);
      // The courier brings the money of the last days a little later.
      const isPaid = status === "delivered" && daysAgo > 9;
      const order: InstanceType<typeof OrderModel> = new OrderModel({
        customer: customer?._id ?? null,
        isGuest: !customer,
        customerName: person,
        customerEmail: `${slugify(person)}@example.com`,
        customerPhone: `0300 000${String(content.people.indexOf(person) + 10).padStart(4, "0")}`,
        shippingAddress: `House ${1 + Math.floor(chance() * 90)}, Street ${1 + Math.floor(chance() * 20)}, ${pick(content.cities)}`,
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

export const makeDemoShop = async (slug: string, name: string) => {
  const store = await StoreModel.create({ slug, name, plan: "pro", status: "active", isDemo: true });
  const password = randomBytes(9).toString("base64url");

  return tenantContextStorage.run({ storeId: store.id, role: null, userId: null, isPlatformAdmin: false }, async () => {
    const owner = await UserModel.create({ name: "Demo Owner", email: `owner@${slug}.example.com`, password, role: "store_admin", staffTier: "owner", storeId: store._id });
    const by: By = { createdBy: owner._id, updatedBy: owner._id };

    await getStoreSettings();
    const nobodysPassword = await bcrypt.hash(randomBytes(24).toString("hex"), 10);
    const [, categories, customers] = await Promise.all([
      SettingsModel.updateOne(
        {},
        {
          storeName: name,
          storeTagline: "Festive, formal and everyday wear",
          storeDescription: "A small house for festive wear, everyday dresses, suits and shoes. Chosen by hand, sent all over Pakistan.",
          storeEmail: `hello@${slug}.example.com`,
          supportEmail: `hello@${slug}.example.com`,
          primaryColor: "#2a1720",
          secondaryColor: "#b7794a",
          metaTitle: name,
          metaDescription: "Festive wear, dresses, suits and shoes. Free delivery over Rs 5,000.",
          ogImage: content.hero.image,
          deliveryFee: 250,
          freeDeliveryThreshold: 5000,
          returnDays: 7
        }
      ),
      CategoryModel.create(
        content.categories.map(({ key, ...category }, sortOrder) => ({
          ...category,
          slug: slugify(category.name),
          sortOrder,
          ...(key === "women" || key === "men" ? { sizeChart: { ...content[`${key}Chart`], rows: content[`${key}Chart`].rows.map(([size, ...values]) => ({ size, values })) } } : {}),
          ...by
        }))
      ),
      UserModel.insertMany(
        content.people.slice(0, 7).map((person, index) => ({ name: person, email: `${slugify(person)}@example.com`, password: nobodysPassword, role: "customer", storeId: store._id, createdAt: new Date(Date.now() - (55 - index * 8) * day) }))
      )
    ]);

    const products = await ProductModel.create(
      content.products.map((product, index) => ({
        ...productFields(product, index),
        category: categories[content.categories.findIndex((category) => category.key === product.category)]!._id,
        // The last one in the list is the newest.
        createdAt: new Date(Date.now() - (content.products.length - index) * 2 * day),
        ...by
      }))
    );
    const idOf = (wanted: string) => products.find((product) => product.name === wanted)!.id as string;
    const collections = await CollectionModel.create(
      [...content.collections, content.sale.collection].map(({ products: names, ...collection }, sortOrder) => ({ ...collection, sourceType: "manual" as const, linkedProducts: names.map(idOf), sortOrder, ...by }))
    );

    const [orders] = await Promise.all([
      makeOrders(owner.id, products, customers),
      makeHome(by, owner.id, idOf),
      ReviewModel.create(
        [...content.reviews, content.newReview].map(([product, rating, title, comment], index, all) => {
          const person = content.people[index % content.people.length]!;
          const isNew = index === all.length - 1;
          return { product: idOf(product), customerName: person, customerEmail: `${slugify(person)}@example.com`, rating, title, comment, status: isNew ? ("pending" as const) : ("approved" as const), isFeatured: rating === 5 && index < 14 && !isNew, createdAt: new Date(Date.now() - (all.length - index) * 3 * day) };
        })
      ),
      FAQModel.create(content.faqs.map(([question, answer, category], sortOrder) => ({ question, answer, category, slug: slugify(question), sortOrder, ...by }))),
      CouponModel.create({ code: "WELCOME10", title: "10% for the first order", discountType: "percentage", discountValue: 10, minimumOrderAmount: 3000 }),
      ContactMessageModel.create(content.messages.map(([subject, message], index) => ({ name: content.people[index + 8]!, email: `${slugify(content.people[index + 8]!)}@example.com`, subject, message, source: "website_contact_form" as const, createdAt: new Date(Date.now() - (index + 1) * 5 * 60 * 60 * 1000) }))),
      StockRequestModel.create(["Hira Malik", "Sadia Noor"].map((person, index) => ({ product: idOf("Woven Leather Handbag"), productName: "Woven Leather Handbag", name: person, phone: `0300 000${50 + index}00`, phoneKey: phoneKey(`0300 000${50 + index}00`) })))
    ]);

    // Last, so that the old orders keep the normal prices.
    const saleEnd = new Date(Date.now() + 5 * day).toISOString().slice(0, 10);
    await createSale(createSaleSchema.parse({ body: { name: content.sale.name, percent: content.sale.percent, scope: "collection", target: collections.at(-1)!.id, endDate: saleEnd, isActive: true } }).body);

    return { email: owner.email, password, products: products.length, orders };
  });
};
