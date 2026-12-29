import { env } from "../config/env.js";
import { NotificationModel } from "../models/notification.model.js";
import { newsKinds, PushDeviceModel, type NewsKind, type PushDevice } from "../models/pushDevice.model.js";
import { UserModel } from "../models/user.model.js";
import { ApiError } from "../utils/api-error.js";
import { logger } from "../utils/logger.js";
import { pushKeysFrom, sendToPhone, type PushAnswer, type PushKeys } from "../utils/web-push.js";
import type { ChangePushDeviceInput, SavePushDeviceInput } from "../validations/push.validation.js";

const mostDevices = 10;

let keys: PushKeys | null = null;
const ourKeys = () => (keys ??= pushKeysFrom(env.jwtSecret));
/** The carriers want to know whom to write to when something is wrong. They refuse "localhost". */
const contact = () => (env.adminUrl.startsWith("https://") ? env.adminUrl : "https://shoppilot.example");

const forOwner = ({ _id, name, kinds, endpoint, seenAt, createdAt }: PushDevice) => ({ id: String(_id), name, kinds, endpoint, seenAt, createdAt });

/** The key that a browser needs to say yes, and where this person hears from us already. */
export const listPushDevices = async (userId: string) => {
  const devices = await PushDeviceModel.find({ user: userId }).sort({ seenAt: -1 }).lean();
  return { publicKey: ourKeys().publicKey, devices: devices.map(forOwner) };
};

export const savePushDevice = async (userId: string, { endpoint, kinds, ...input }: SavePushDeviceInput, session: string | null = null) => {
  const before = await PushDeviceModel.findOne({ endpoint }).select("user").lean();
  // Somebody else signed in on this phone: it starts anew, with what everybody hears about at first.
  if (before && String(before.user) !== userId) await PushDeviceModel.deleteOne({ _id: before._id });
  const device = await PushDeviceModel.findOneAndUpdate(
    { endpoint },
    { $set: { ...input, user: userId, session, seenAt: new Date(), ...(kinds ? { kinds } : {}) } },
    { returnDocument: "after", upsert: true, setDefaultsOnInsert: true, runValidators: true }
  ).lean();

  const tooMany = await PushDeviceModel.find({ user: userId }).sort({ seenAt: -1 }).skip(mostDevices).select("_id").lean();
  if (tooMany.length) await PushDeviceModel.deleteMany({ _id: { $in: tooMany.map(({ _id }) => _id) } });
  return forOwner(device!);
};

const notThere = () => new ApiError(404, "This device is not in your list anymore");

export const changePushDevice = async (userId: string, id: string, { kinds }: ChangePushDeviceInput) => {
  const device = await PushDeviceModel.findOneAndUpdate({ _id: id, user: userId }, { $set: { kinds } }, { returnDocument: "after", runValidators: true }).lean();
  if (!device) throw notThere();
  return forOwner(device);
};

export const removePushDevice = async (userId: string, id: string) => {
  const { deletedCount } = await PushDeviceModel.deleteOne({ _id: id, user: userId });
  if (!deletedCount) throw notThere();
};

/** Signing out: from then on this browser hears nothing. It is fine when it never did. */
export const forgetPushDevice = async (userId: string, endpoint: string) => {
  await PushDeviceModel.deleteOne({ endpoint, user: userId });
};

type News = { title: string; body: string; url: string; tag: string; unread?: number };

const send = async (device: PushDevice, news: News, isUrgent: boolean): Promise<PushAnswer> => {
  try {
    const answer = await sendToPhone(device, JSON.stringify(news), ourKeys(), contact(), isUrgent);
    if (answer === "gone") await PushDeviceModel.deleteOne({ _id: device._id });
    return answer;
  } catch (error) {
    // The address of a phone is private, so it does not go into the log.
    logger.warn("News did not reach a phone", { device: String(device._id), error: error instanceof Error ? error.name : "unknown" });
    return "failed";
  }
};

export const tryPushDevice = async (userId: string, id: string) => {
  const device = await PushDeviceModel.findOne({ _id: id, user: userId }).lean();
  if (!device) throw notThere();
  const answer = await send(device, { title: "It works", body: "This is how a new order looks and sounds.", url: "/notifications", tag: "try" }, true);
  if (answer === "gone") throw new ApiError(409, "This device does not answer anymore. Please turn it on again there.");
  if (answer === "failed") throw new ApiError(502, "We could not reach this device. Please try again in a minute.");
};

type Notice = { _id: unknown; title: string; message: string; category: string; actionUrl?: string | null };

const isNewsKind = (category: string): category is NewsKind => (newsKinds as readonly string[]).includes(category);

/** The most a lock screen shows, and far below what a carrier takes. */
const short = (text: string, most: number) => (text.length > most ? `${text.slice(0, most - 1).trimEnd()}…` : text);

/**
 * The same news as under the bell, on the phones of the team. Nobody waits for it, and it never makes an order
 * fail. Only people who still work here hear it, and no phone from before their last password.
 */
export const pushNews = async (notice: Notice) => {
  if (!isNewsKind(notice.category)) return;
  const devices = await PushDeviceModel.find({ kinds: notice.category }).lean();
  if (!devices.length) return;

  const [people, unread] = await Promise.all([
    UserModel.find({ _id: { $in: devices.map(({ user }) => user) }, isActive: true, role: { $in: ["super_admin", "store_admin"] } }).select("passwordChangedAt").lean(),
    NotificationModel.countDocuments({ recipientType: "all_admins", isRead: false })
  ]);
  const passwordOf = new Map(people.map((person) => [String(person._id), person.passwordChangedAt?.getTime() ?? 0]));
  const listening = devices.filter(({ user, seenAt }) => seenAt.getTime() >= (passwordOf.get(String(user)) ?? Infinity));

  const news = { title: short(notice.title, 80), body: short(notice.message, 220), url: notice.actionUrl || "/notifications", tag: String(notice._id), unread };
  const isUrgent = notice.category === "order" || notice.category === "payment";
  await Promise.all(listening.map((device) => send(device, news, isUrgent)));
};
