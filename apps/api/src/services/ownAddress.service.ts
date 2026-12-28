import { randomBytes } from "node:crypto";
import { isIP } from "node:net";
import type { Types } from "mongoose";
import { env } from "../config/env.js";
import { requireStoreId, tenantContextStorage } from "../context/tenant-context.js";
import { StoreModel, type Store } from "../models/store.model.js";
import { look as internet, type Answer, type Look } from "../utils/address-check.js";
import { ApiError } from "../utils/api-error.js";
import { logger } from "../utils/logger.js";
import { type AddressLine, isOurs, keyOf, linesFor, namesOf, proofLine, readAddress, slugInOurs, splitAddress } from "../utils/own-address.js";
import { isLocalAddress } from "../utils/setup-steps.js";
import { oldUrlOf, shopUrlOf } from "../utils/shop-url.js";
import { createSystemNotification } from "./notification.service.js";

// "noor.pk" instead of "noor.example.com". The owner writes two lines at the company they bought the name from. We look
// whether they are right, whether the name really belongs to this shop, and whether it opens with https. Only then do
// shoppers go there. When it stops working, they go to the old address again, so a shop is never gone.

const minute = 60_000;
const hour = 60 * minute;
/** How long a name may be silent before shoppers go to the old address again. */
const patienceMs = 3 * hour;

type Own = NonNullable<Store["ownAddress"]>;
type Shop = Pick<Store, "slug"> & { ownAddress?: Own | null };

const hostOf = (url: string) => new URL(url).hostname;

/** With one address for everything there is nothing to choose, and names cannot lead to a developer's computer. */
export const canHaveOwnAddress = () => env.storefrontUrl.includes("{slug}") && !isLocalAddress(env.storefrontUrl);

// --- For the store and the server in front of it ---

const claimOf = (host: string) => StoreModel.findOne({ "ownAddress.key": keyOf(host), "ownAddress.provenAt": { $ne: null } }).select("slug status ownAddress").lean<Shop & Pick<Store, "status">>();

/** The free address of a hosting company, such as "noor.some-host.com", opens the shop "noor". */
const isNamedAfterShop = async (host: string) => {
  const [first] = splitAddress(host).front.split(".");
  return Boolean(first && first !== "www" && (await StoreModel.exists({ slug: first })));
};

/**
 * Which shop is at this address, and where shoppers should go instead. `isUnknown`: this name leads to us, but
 * belongs to nobody. The store then says so, instead of showing the main shop under a strange name.
 */
export const findShopAt = async (host: string): Promise<{ slug: string | null; goTo: string | null; isUnknown: boolean }> => {
  const name = host.toLowerCase();
  const claimed = await claimOf(name);
  const slug = slugInOurs(name, env.storefrontUrl);
  const shop = claimed && namesOf(claimed.ownAddress!.name).includes(name) ? claimed : slug ? await StoreModel.findOne({ slug }).select("slug ownAddress").lean<Shop>() : null;
  if (!shop) return { slug: null, goTo: null, isUnknown: canHaveOwnAddress() && !isOurs(name, env.storefrontUrl) && !isIP(name) && !(await isNamedAfterShop(name)) };
  const own = shop.ownAddress;
  return { slug: shop.slug, goTo: own?.liveSince && own.name !== name ? `https://${own.name}` : null, isUnknown: false };
};

/** A server that makes certificates by itself asks this first. Otherwise anybody could have it make thousands. */
export const mayHaveCertificate = async (host: string) => {
  const name = host.toLowerCase();
  if (name === hostOf(oldUrlOf("www")) || oldUrlOf("www").endsWith(`www.${name}`)) return true;
  const slug = slugInOurs(name, env.storefrontUrl);
  if (slug) return Boolean(await StoreModel.exists({ slug }));
  const claimed = await claimOf(name);
  return Boolean(claimed && claimed.status === "active" && namesOf(claimed.ownAddress!.name).includes(name));
};

let origins = new Set<string>();
/** Whether a browser at this address is a shopper of one of our shops. */
export const isShopOrigin = (origin: string) => origins.has(origin);
export const readShopOrigins = async () => {
  const stores = await StoreModel.find({ "ownAddress.provenAt": { $ne: null }, status: "active" }).select("ownAddress.name").lean<Shop[]>();
  origins = new Set(stores.flatMap(({ ownAddress }) => namesOf(ownAddress!.name).map((name) => `https://${name}`)));
};

// --- Looking ---

type SeenLine = AddressLine & { state: "right" | "missing" | "wrong"; found: string[] };
type Seen = { isProven: boolean; needsProof: boolean; answer: Answer; lines: SeenLine[] };

const inspect = async (slug: string, { name, code }: Pick<Own, "name" | "code">, look: Look): Promise<Seen> => {
  const target = hostOf(oldUrlOf(slug));
  const { bought } = splitAddress(name);
  const names = namesOf(name);
  const [numbers, answers, texts] = await Promise.all([
    look.numbers(target),
    Promise.all(names.map((each) => look.visit(each))),
    look.texts(`${proofLine(name, code).name}.${bought}`)
  ]);
  const answerOf = new Map(names.map((each, index) => [each, answers[index]!]));
  let isNamed = false;

  const lines = await Promise.all(
    linesFor(name, target, numbers).map(async (line): Promise<SeenLine> => {
      const host = line.name === "@" ? bought : `${line.name}.${bought}`;
      const works = answerOf.get(host) === "works";
      if (line.type === "CNAME") {
        const found = await look.cname(host);
        // The name says which shop it is, so this is the proof as well.
        if (found.includes(target)) isNamed = true;
        const is = found.length ? found : await look.numbers(host);
        const isRight = works || found.includes(target) || (is.length > 0 && is.every((each) => numbers.includes(each)));
        return { ...line, state: isRight ? "right" : is.length ? "wrong" : "missing", found: isRight ? [] : is };
      }
      const found = await look.numbers(host);
      const isRight = works || (found.includes(line.value) && found.every((each) => numbers.includes(each)));
      return { ...line, state: isRight ? "right" : found.length ? "wrong" : "missing", found: isRight ? [] : found.filter((each) => !numbers.includes(each)) };
    })
  );
  const isProven = isNamed || texts.includes(proofLine(name, code).value);
  const isHere = lines.some(({ state }) => state === "right");
  return {
    isProven,
    // Somebody hides the names behind their own numbers, or wrote only a number.
    needsProof: !isProven && isHere,
    answer: answerOf.get(name)!,
    lines: [...lines, ...(!isProven && isHere ? [{ ...proofLine(name, code), state: texts.length ? "wrong" : "missing", found: texts } satisfies SeenLine] : [])]
  };
};

const isDuplicate = (error: unknown) => (error as { code?: unknown }).code === 11000;
const tell = (storeId: Types.ObjectId, notice: { title: string; message: string; type: "success" | "error"; priority?: "urgent" }) =>
  tenantContextStorage
    .run({ storeId: String(storeId), role: null, userId: null, isPlatformAdmin: false }, () => createSystemNotification({ ...notice, category: "settings", actionUrl: "/web-address", actionLabel: "Look" }))
    .catch((error: unknown) => logger.error("A notice about a web address was not written", { error: error instanceof Error ? error.message : String(error) }));

/** Somebody bought a name that another shop had before. That shop loses it when it can no longer prove it. */
const takeFromOldShop = async (key: string, look: Look) => {
  const holder = await StoreModel.findOne({ "ownAddress.key": key, "ownAddress.provenAt": { $ne: null } });
  if (!holder?.ownAddress) return true;
  if ((await inspect(holder.slug, holder.ownAddress, look)).isProven) return false;
  await StoreModel.updateOne({ _id: holder._id, "ownAddress.key": key }, { $unset: { "ownAddress.provenAt": 1, "ownAddress.liveSince": 1, "ownAddress.failingSince": 1 } });
  await tell(holder._id, { title: `${key} is not yours any more`, message: "Another shop has proven that it owns this name. Your shop is at its old address again.", type: "error", priority: "urgent" });
  return true;
};

/** Looks once, writes down what it saw, and moves the shop when everything is right. */
const checkStore = async (storeId: Types.ObjectId, look: Look) => {
  const store = await StoreModel.findById(storeId);
  const own = store?.ownAddress;
  if (!store || !own) return null;
  const seen = await inspect(store.slug, own, look);
  const now = new Date();
  // Somebody may have changed the name in the meantime. Then this answer is about nothing.
  const still = { _id: store._id, "ownAddress.name": own.name, "ownAddress.code": own.code };
  let { provenAt } = own;
  if (seen.isProven && !provenAt) {
    const prove = () => StoreModel.updateOne(still, { $set: { "ownAddress.provenAt": now } });
    try {
      await prove();
    } catch (error) {
      if (!isDuplicate(error)) throw error;
      if (!(await takeFromOldShop(own.key, look))) throw new ApiError(409, "Another shop on this website uses this address already.");
      await prove();
    }
    provenAt = now;
    // Some servers make the certificate at the first visit, and only for a proven name.
    if (seen.answer !== "works") seen.answer = await look.visit(own.name);
  }

  await StoreModel.updateOne(still, { $set: { "ownAddress.checkedAt": now, "ownAddress.answer": seen.answer, "ownAddress.needsProof": seen.needsProof && !provenAt, "ownAddress.lines": provenAt ? seen.lines.filter(({ type }) => type !== "TXT") : seen.lines } });
  if (seen.answer === "works" && provenAt) {
    const { modifiedCount } = await StoreModel.updateOne({ ...still, "ownAddress.liveSince": null }, { $set: { "ownAddress.liveSince": now }, $unset: { "ownAddress.failingSince": 1 } });
    if (modifiedCount) await tell(store._id, { title: `Your shop is at ${own.name} now`, message: `Your old address leads there too, so no link is lost.`, type: "success" });
    else await StoreModel.updateOne(still, { $unset: { "ownAddress.failingSince": 1 } });
  } else if (own.liveSince) {
    // When our own store does not answer either, it is not the fault of the name.
    if ((await look.visit(hostOf(oldUrlOf(store.slug)))) !== "works") return store._id;
    if (!own.failingSince) await StoreModel.updateOne(still, { $set: { "ownAddress.failingSince": now } });
    else if (now.getTime() - own.failingSince.getTime() >= patienceMs) {
      const { modifiedCount } = await StoreModel.updateOne({ ...still, "ownAddress.liveSince": { $ne: null } }, { $unset: { "ownAddress.liveSince": 1 } });
      if (modifiedCount) await tell(store._id, { title: `${own.name} does not open any more`, message: "Your shop is at its old address again, so shoppers still find it. Is the name still paid for?", type: "error", priority: "urgent" });
    }
  }
  await readShopOrigins();
  return store._id;
};

// --- For the owner ---

export type AddressState = "lines" | "proof" | "lock" | "elsewhere" | "open" | "silent";

const stateOf = ({ name, lines, liveSince, failingSince, needsProof, provenAt, answer }: Own): AddressState => {
  if (liveSince) return failingSince ? "silent" : "open";
  if (needsProof) return "proof";
  const main = splitAddress(name).front || "@";
  if (!provenAt || lines.some((line) => line.name === main && line.state !== "right")) return "lines";
  return answer === "other" ? "elsewhere" : "lock";
};

const readShop = async () => {
  const store = await StoreModel.findById(requireStoreId()).select("slug ownAddress");
  if (!store) throw new ApiError(404, "Store not found");
  return store;
};

export const getOwnAddress = async (look: Look = internet) => {
  const store = await readShop();
  const own = store.ownAddress;
  const base = { canHave: canHaveOwnAddress(), url: shopUrlOf(store), oldUrl: oldUrlOf(store.slug) };
  if (!own) return { ...base, own: null };
  // Before the first look there are only the lines to write.
  const lines = own.lines.length ? own.lines : linesFor(own.name, hostOf(oldUrlOf(store.slug)), await look.numbers(hostOf(oldUrlOf(store.slug)))).map((line): SeenLine => ({ ...line, state: "missing", found: [] }));
  return {
    ...base,
    own: {
      name: own.name,
      bought: splitAddress(own.name).bought,
      other: namesOf(own.name)[1] ?? null,
      state: stateOf(own),
      openSince: own.liveSince ?? null,
      /** It was open, and shoppers go to the old address again. */
      hasStopped: Boolean(own.failingSince && !own.liveSince),
      checkedAt: own.checkedAt ?? null,
      lines: lines.map(({ type, name, value, state, found }) => ({ type, name, value, state, found: [...found] }))
    }
  };
};

export const wishForAddress = async (text: string, look: Look = internet) => {
  if (!canHaveOwnAddress()) throw new ApiError(409, "This website cannot give shops an address of their own yet. Ask the person who runs it.");
  const name = readAddress(text);
  if (!name) throw new ApiError(400, "Please write the address like this: noor.pk");
  if (isOurs(name, env.storefrontUrl)) throw new ApiError(400, "This address belongs to this website. Please write the name that you bought.");
  const store = await readShop();
  if (store.ownAddress?.name === name) return getOwnAddress(look);
  // From "noor.pk" to "www.noor.pk" is the same name, so what we know about it stays true.
  const isSameName = store.ownAddress?.key === keyOf(name);
  const own = { name, key: keyOf(name), code: isSameName ? store.ownAddress!.code : randomBytes(8).toString("hex"), wishedAt: new Date(), ...(isSameName && store.ownAddress!.provenAt ? { provenAt: store.ownAddress!.provenAt } : {}) };
  await StoreModel.updateOne({ _id: store._id }, { $set: { ownAddress: own } }, { runValidators: true });
  await readShopOrigins();
  return getOwnAddress(look);
};

export const checkOwnAddress = async (look: Look = internet) => {
  const store = await readShop();
  if (!store.ownAddress) throw new ApiError(404, "Please write your address first.");
  await checkStore(store._id, look);
  return getOwnAddress(look);
};

export const removeOwnAddress = async (look: Look = internet) => {
  await StoreModel.updateOne({ _id: requireStoreId() }, { $set: { ownAddress: null } });
  await readShopOrigins();
  return getOwnAddress(look);
};

// --- By itself ---

const atOnce = 20;

/** New names every ten minutes for a week, so nobody has to sit and wait. Open ones every hour. All others once a day. */
export const checkDueAddresses = async (look: Look = internet, now = Date.now()) => {
  const before = (ms: number) => ({ $not: { $gt: new Date(now - ms) } });
  const due = await StoreModel.find({
    status: "active",
    ownAddress: { $ne: null },
    $or: [
      { "ownAddress.liveSince": null, "ownAddress.wishedAt": { $gt: new Date(now - 7 * 24 * hour) }, "ownAddress.checkedAt": before(10 * minute) },
      { "ownAddress.failingSince": { $ne: null }, "ownAddress.liveSince": { $ne: null }, "ownAddress.checkedAt": before(10 * minute) },
      { "ownAddress.liveSince": { $ne: null }, "ownAddress.checkedAt": before(hour) },
      { "ownAddress.checkedAt": before(24 * hour) }
    ]
  })
    .select("ownAddress.checkedAt")
    .limit(atOnce)
    .lean<Array<{ _id: Types.ObjectId; ownAddress: { checkedAt?: Date } }>>();
  for (const { _id, ownAddress } of due) {
    // With several servers, only one of them looks.
    const { modifiedCount } = await StoreModel.updateOne({ _id, "ownAddress.checkedAt": ownAddress.checkedAt ?? null }, { $set: { "ownAddress.checkedAt": new Date(now) } });
    if (!modifiedCount) continue;
    await checkStore(_id, look).catch((error: unknown) => logger.warn("A web address could not be checked", { storeId: String(_id), error: error instanceof Error ? error.message : String(error) }));
  }
  return due.length;
};

export const startAddressClock = (everyMs = minute) => {
  let isBusy = false;
  const tick = async () => {
    if (isBusy) return;
    isBusy = true;
    try {
      await readShopOrigins();
      if (canHaveOwnAddress()) await checkDueAddresses();
    } catch (error) {
      logger.warn("The addresses of the shops could not be read", { error: error instanceof Error ? error.message : String(error) });
    } finally {
      isBusy = false;
    }
  };
  void tick();
  return setInterval(() => void tick(), everyMs).unref();
};
