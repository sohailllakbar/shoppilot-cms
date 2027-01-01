import { randomBytes } from "node:crypto";
import { Readable } from "node:stream";
import { StringDecoder } from "node:string_decoder";
import { createGunzip, createGzip } from "node:zlib";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { env } from "../config/env.js";
import { StoreModel, type Store } from "../models/store.model.js";
import { staffRoles, UserModel } from "../models/user.model.js";
import { ApiError } from "../utils/api-error.js";
import { logger } from "../utils/logger.js";
import { copyFormat, copyKind, hideSecrets, marksIn, moveIds, newMarks, readLine, showSecrets, writeLine, type CopyHead, type Raw } from "../utils/shop-copy.js";
import type { OpenCopyInput } from "../validators/store.validation.js";
import { recordAuditLog } from "./audit-log.service.js";
import { defaultSettings } from "./settings.service.js";
import { resolveActorEmail, viaPlatform, type Actor } from "./store.service.js";
import { tenantScopedModels } from "./tenant-data.registry.js";

/**
 * These belong to one phone or browser, not to the shop. And the card company: a second shop must never take money
 * for the account of the first one, so the owner types the keys again. What was paid is copied.
 */
export const neverCopied = ["AdminSession", "PaymentAccount", "PayPage", "PushDevice"];
/** The shop itself: what somebody needs who opens the same shop for another client. */
export const shopItself = [
  "AnnouncementBarSettings", "AnnouncementItem", "Article", "Banner", "Category", "Collection", "Coupon", "FAQ", "Finder", "HeroSection", "Inventory", "NavigationItem", "Offer", "Page",
  "PageSection", "Product", "AttributeGroup", "AttributeDefinition", "Sale", "Settings", "ShippingZone", "TaxRule", "Translation"
];
/** What has happened in it, and with whom. */
export const lifeOfShop = [
  "Cart", "ContactMessage", "CustomerProfile", "DesignBackup", "Expense", "GiftCard", "InventoryHistory", "Invoice", "InvoiceHistory", "NewsletterSubscriber", "Notification", "Order",
  "PaymentHistory", "PaymentTransaction", "ReturnRequest", "ReturnRequestHistory", "Review", "StockRequest", "TaxCalculationLog", "User", "Wishlist"
];

const copied = tenantScopedModels.filter(({ modelName }) => !neverCopied.includes(modelName));
const atOnce = 500;
/** More than any shop has. It stops a small file that unpacks to something endless. */
const mostBytes = 2 * 1024 * 1024 * 1024;
const notACopy = "This file is not a complete copy of a shop. Please choose the file that you downloaded here.";

/** One moment for the whole file: an order that comes in meanwhile is not half in it. */
const sameMoment = async (storeId: mongoose.Types.ObjectId) => {
  const session = await mongoose.startSession({ snapshot: true });
  try {
    await StoreModel.collection.findOne({ _id: storeId }, { session });
    return session;
  } catch (error) {
    // Not every database can do this. A copy made at a quiet moment is as good.
    logger.warn("A copy of a shop is made without a snapshot", { error: error instanceof Error ? error.message : String(error) });
    await session.endSession();
    return undefined;
  }
};

/** Everything of a shop as one packed file, a piece at a time: a large shop does not fit into the memory. */
export const makeShopCopy = async (id: string, actor: Actor) => {
  const store = await StoreModel.collection.findOne({ _id: new mongoose.Types.ObjectId(id) });
  if (!store) throw new ApiError(404, "Store not found");

  const session = await sameMoment(store._id);
  const everyId = async function* (counts: Record<string, number>) {
    yield store._id;
    for (const { modelName, collection } of copied) {
      counts[modelName] = 0;
      for await (const { _id } of collection.find({ storeId: store._id }, { projection: { _id: 1 }, session })) {
        counts[modelName] += 1;
        yield _id;
      }
    }
  };
  const lines = async function* () {
    try {
      const counts: Record<string, number> = {};
      const marks = new Set<string>();
      for await (const each of everyId(counts)) for (const mark of marksIn([each])) marks.add(mark);
      yield writeLine({ kind: copyKind, format: copyFormat, madeAt: new Date(), marks: [...marks], counts, store } satisfies CopyHead);

      let records = 0;
      for (const { modelName, collection } of copied) {
        for await (const record of collection.find({ storeId: store._id }, { session })) {
          records += 1;
          yield writeLine([modelName, modelName === "User" ? hideSecrets(record, env.jwtSecret) : record]);
        }
      }
      yield writeLine({ end: true, records });
      await recordAuditLog({ action: "store.copy_made", actorId: actor.userId, actorEmail: await resolveActorEmail(actor), storeId: id, storeSlug: String(store.slug), metadata: { records, ...viaPlatform(actor) } });
    } finally {
      await session?.endSession();
    }
  };
  return Readable.from(lines(), { objectMode: false }).pipe(createGzip());
};

/** Unpacks the file, and gives one line after the other. */
const linesOf = async function* (file: Readable) {
  const unpacked = createGunzip();
  const stop = () => unpacked.destroy(new ApiError(400, notACopy));
  file.once("aborted", stop).once("error", stop).pipe(unpacked);
  const decoder = new StringDecoder("utf8");
  let rest = "";
  let bytes = 0;
  try {
    for await (const chunk of unpacked as AsyncIterable<Buffer>) {
      bytes += chunk.length;
      if (bytes > mostBytes) throw new ApiError(413, "This file is too large.");
      const parts = (rest + decoder.write(chunk)).split("\n");
      rest = parts.pop()!;
      yield* parts;
    }
  } finally {
    // The browser hears the answer only when somebody has listened to the end.
    file.unpipe(unpacked);
    file.resume();
  }
};

const isRecord = (value: unknown): value is Raw => Boolean(value) && typeof value === "object" && !Array.isArray(value);

const readHead = (line: string | void): CopyHead => {
  const head = line ? readLine(line) : null;
  if (!isRecord(head) || head.kind !== copyKind || !isRecord(head.store) || !(head.store._id instanceof mongoose.mongo.ObjectId) || !Array.isArray(head.marks) || !head.marks.every((mark) => /^[0-9a-f]{10}$/.test(String(mark)))) throw new ApiError(400, notACopy);
  if (Number(head.format) > copyFormat) throw new ApiError(400, "This copy was made by a newer version of ShopPilot. Please update this one first.");
  return head as CopyHead;
};

/**
 * The same shop for another client: with its design and products, but never with the accounts, the phone or the name of
 * the old one. A forgotten bank account would send the money of the new client's customers to somebody else.
 */
export const settingsForSomebodyElse = {
  storeEmail: defaultSettings.storeEmail, supportEmail: defaultSettings.supportEmail, storePhone: "", storeAddress: "", taxNumber: "", logo: "", logoPublicId: "", favicon: "", faviconPublicId: "", ogImage: "", ogImagePublicId: "",
  metaTitle: "", metaDescription: "", socialLinks: { facebook: "", instagram: "", twitter: "", linkedin: "", youtube: "", tiktok: "", whatsapp: "" },
  payTo: [], payNote: "", bankTransferDetails: "", bankTransferEnabled: false, metaPixelId: "", tiktokPixelId: "", googleAnalyticsId: "", copyrightText: "",
  // Like every new shop: people can look around, and order when the owner is ready.
  isStoreActive: false, maintenanceMessage: "We open soon. You can look around already.", onboardingDismissedAt: null, updatedBy: null,
  parcelCosts: { parcel: null, back: null }
};

/** Opens a copy as a new shop, beside the old one or instead of it. */
export const openShopCopy = async (file: Readable, { name, slug, withLife }: OpenCopyInput, actor: Actor) => {
  const lines = linesOf(file);
  let storeId: mongoose.Types.ObjectId | null = null;
  try {
    if (await StoreModel.exists({ slug })) throw new ApiError(409, "Another shop has this web address already. Please choose another one.");
    const head = readHead((await lines.next()).value);
    const marks = newMarks(head.marks.map(String));
    const { _id, plan, createdAt, owner } = moveIds(head.store, marks) as Store;
    // Closed until everything is in it.
    storeId = _id;
    await StoreModel.collection.insertOne({ _id, name, slug, status: "suspended", plan, isDemo: false, owner: withLife ? owner : null, createdAt, updatedAt: new Date() });

    const uselessPassword = await bcrypt.hash(randomBytes(32).toString("hex"), 10);
    const collections = new Map(copied.map(({ modelName, collection }) => [modelName, collection]));
    const waiting = new Map<string, Raw[]>();
    const leftOut: string[] = [];
    const counts: Record<string, number> = {};
    let withoutPassword = 0;
    let isComplete = false;
    let records = 0;

    const save = async (modelName: string) => {
      let batch = waiting.get(modelName) ?? [];
      waiting.delete(modelName);
      if (modelName === "User") {
        const staff = batch.filter(({ role }) => role !== "customer").map(({ email }) => String(email));
        const taken = new Set((await UserModel.find({ email: { $in: staff }, role: { $ne: "customer" } }).setOptions({ skipTenantScope: true }).select("email").lean()).map(({ email }) => email));
        leftOut.push(...taken);
        batch = batch.filter(({ role, email }) => role === "customer" || !taken.has(String(email)));
      }
      if (!batch.length) return;
      counts[modelName] = (counts[modelName] ?? 0) + batch.length;
      await collections.get(modelName)!.insertMany(batch, { ordered: false });
    };

    for await (const line of lines) {
      const read = readLine(line);
      if (isRecord(read) && read.end === true) {
        isComplete = read.records === records;
        break;
      }
      if (!Array.isArray(read) || !isRecord(read[1])) throw new ApiError(400, notACopy);
      records += 1;
      const modelName = String(read[0]);
      if (!collections.has(modelName)) throw new ApiError(400, "This copy was made by a newer version of ShopPilot. Please update this one first.");
      if (!withLife && !shopItself.includes(modelName)) continue;

      let record: Raw = { ...(moveIds(read[1], marks) as Raw), storeId };
      if (modelName === "User") {
        // Whoever could write "platform_admin" into a file would own every shop.
        if (!["customer", ...staffRoles.filter((role) => role !== "platform_admin")].includes(String(record.role))) throw new ApiError(400, notACopy);
        record = { ...showSecrets(record, env.jwtSecret, uselessPassword), storeId };
        if (record.password === uselessPassword) withoutPassword += 1;
      }
      if (modelName === "Settings") record = { ...record, ...(withLife ? {} : settingsForSomebodyElse), ...(withLife && name === head.store.name ? {} : { storeName: name }) };
      // What this shop pays, and whom, is nobody else's business.
      if (modelName === "Inventory" && !withLife) record = { ...record, costPrice: 0, supplierName: "", supplierContact: "" };
      if (modelName === "Coupon" && !withLife) record = { ...record, usedCount: 0 };

      const batch = waiting.get(modelName) ?? [];
      waiting.set(modelName, batch);
      if (batch.push(record) >= atOnce) await save(modelName);
    }
    if (!isComplete) throw new ApiError(400, notACopy);
    for (const modelName of [...waiting.keys()]) await save(modelName);

    const status = "active";
    const isOwnerHere = withLife && owner && (await UserModel.exists({ _id: owner }).setOptions({ skipTenantScope: true }));
    await StoreModel.collection.updateOne({ _id }, { $set: { status, ...(isOwnerHere ? {} : { owner: null }) } });
    await recordAuditLog({ action: "store.copy_opened", actorId: actor.userId, actorEmail: await resolveActorEmail(actor), storeId: String(_id), storeSlug: slug, metadata: { from: head.store.slug, madeAt: head.madeAt, withLife, records, ...viaPlatform(actor) } });
    return { store: { _id: String(_id), name, slug, status, plan }, counts, leftOut, withoutPassword };
  } catch (error) {
    if (storeId) await removeHalfShop(storeId);
    if (error instanceof ApiError) throw error;
    // Not packed, cut off, or no text that we know.
    const isBadFile = error instanceof SyntaxError || String((error as { code?: unknown }).code).startsWith("Z_") || (error as { name?: string }).name?.startsWith("BSON");
    if (isBadFile) throw new ApiError(400, notACopy);
    throw error;
  } finally {
    await lines.return(undefined);
    file.resume();
  }
};

const removeHalfShop = async (storeId: mongoose.Types.ObjectId) => {
  for (const { collection } of copied) await collection.deleteMany({ storeId });
  await StoreModel.collection.deleteOne({ _id: storeId });
};
