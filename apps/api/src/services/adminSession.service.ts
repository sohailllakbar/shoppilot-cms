import { AdminSessionModel, idleDays, type AdminSession } from "../models/adminSession.model.js";
import { PushDeviceModel } from "../models/pushDevice.model.js";
import { UserModel, type UserDocument } from "../models/user.model.js";
import { ApiError } from "../utils/api-error.js";
import { signAuthToken } from "../utils/jwt.js";
import { logger } from "../utils/logger.js";

const day = 24 * 60 * 60 * 1000;
const hour = 60 * 60 * 1000;
const mostSessions = 20;
// Always looked up by the person, who may be the platform owner and then belongs to no store.
const everywhere = { skipTenantScope: true };

type Person = Pick<UserDocument, "id" | "role" | "storeId">;

const tokenFor = ({ id, role, storeId }: Person, sessionId: string) => signAuthToken({ userId: id, role, storeId: storeId ? String(storeId) : null, sessionId }, { expiresIn: "90d" });

/** Signs somebody in on one device. It lasts while they use it, and never longer than three months. */
export const openSession = async (user: Person, device = "") => {
  const session = await AdminSessionModel.create({ user: user.id, storeId: user.storeId ?? null, device });
  const tooMany = await AdminSessionModel.find({ user: user.id }).setOptions(everywhere).sort({ seenAt: -1 }).skip(mostSessions).select("_id").lean();
  if (tooMany.length) await AdminSessionModel.deleteMany({ _id: { $in: tooMany.map(({ _id }) => _id) } }).setOptions(everywhere);
  return tokenFor(user, String(session._id));
};

/** After a new password: this device stays signed in, with a new token, and still hears about new orders. */
export const renewSession = async (user: Person, sessionId: string | null | undefined, device?: string) => {
  const session = sessionId ? await findSession(user.id, sessionId) : null;
  await endSessions(user.id, session ? sessionId : null);
  if (!session) return openSession(user, device);
  await PushDeviceModel.updateMany({ user: user.id, session: sessionId }, { $set: { seenAt: new Date() } }).setOptions(everywhere);
  return tokenFor(user, sessionId!);
};

export const findSession = (userId: string, sessionId: string) =>
  AdminSessionModel.findOne({ _id: sessionId, user: userId }).select("seenAt").setOptions(everywhere).lean<Pick<AdminSession, "_id" | "seenAt">>();

export const isSessionAlive = (session: Pick<AdminSession, "seenAt"> | null, now = Date.now()) => Boolean(session) && now - session!.seenAt.getTime() < idleDays * day;

/** "Seen today" needs no writing at every click. Nobody waits for it either. */
export const touchSession = ({ _id, seenAt }: Pick<AdminSession, "_id" | "seenAt">) => {
  if (Date.now() - seenAt.getTime() < hour) return;
  void AdminSessionModel.updateOne({ _id }, { $set: { seenAt: new Date() } })
    .setOptions(everywhere)
    .exec()
    .catch((error: unknown) => logger.warn("Could not note that a device was used", { error: error instanceof Error ? error.message : String(error) }));
};

export const listSessions = async (userId: string, currentId: string | null) => {
  const sessions = await AdminSessionModel.find({ user: userId }).setOptions(everywhere).sort({ seenAt: -1 }).lean<AdminSession[]>();
  return sessions
    .filter((session) => isSessionAlive(session))
    .map(({ _id, device, seenAt, createdAt }) => ({ id: String(_id), device, seenAt, createdAt, isThis: String(_id) === currentId }))
    .sort((one, other) => Number(other.isThis) - Number(one.isThis));
};

/** Also takes the news off that phone: whoever has it now must not see new orders. */
export const endSession = async (userId: string, sessionId: string) => {
  const { deletedCount } = await AdminSessionModel.deleteOne({ _id: sessionId, user: userId }).setOptions(everywhere);
  await PushDeviceModel.deleteMany({ user: userId, session: sessionId }).setOptions(everywhere);
  if (!deletedCount) throw new ApiError(404, "This device is not signed in anymore");
};

/** Everywhere, or everywhere but here. */
export const endSessions = async (userId: string, exceptId: string | null = null) => {
  const others = { $ne: exceptId };
  await UserModel.updateOne({ _id: userId }, { $set: { sessionsEndedAt: new Date() } }).setOptions(everywhere);
  await AdminSessionModel.deleteMany({ user: userId, ...(exceptId ? { _id: others } : {}) }).setOptions(everywhere);
  await PushDeviceModel.deleteMany({ user: userId, ...(exceptId ? { session: others } : {}) }).setOptions(everywhere);
};
