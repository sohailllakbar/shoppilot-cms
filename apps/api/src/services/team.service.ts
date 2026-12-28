import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { ApiError } from "../utils/api-error.js";
import type { AddTeamMemberInput, UpdateTeamMemberInput } from "../validations/team.validation.js";
import { endSessions } from "./adminSession.service.js";
import { recordAuditLog } from "./audit-log.service.js";
import { assertStaffLimitNotReached, getPlanUsage } from "./plan-limit.service.js";
import { createStoreAdmin, generateTemporaryPassword, removeSecondStep, resetStoreAdminPassword, resolveActorEmail, viaPlatform, type Actor } from "./store.service.js";

/** Everybody who can sign in to this store's admin. Never its customers, never another store's people. */
const teamOf = (storeId: string) => ({ storeId, role: { $in: ["super_admin" as const, "store_admin" as const] } });

export const listTeam = async (storeId: string) => {
  const [members, usage] = await Promise.all([UserModel.find(teamOf(storeId)).sort({ createdAt: 1 }), getPlanUsage(storeId)]);
  return { members: members.map((member) => member.toSafeUser()), places: usage.staffAccounts };
};

/** Nobody chooses a password for somebody else: the answer has one that is shown once. */
export const addTeamMember = async (storeId: string, input: AddTeamMemberInput, actor: Actor) => {
  const password = generateTemporaryPassword();
  const { admin, emailed } = await createStoreAdmin(storeId, { ...input, password }, actor);
  return { member: admin, password, emailed };
};

export const updateTeamMember = async (storeId: string, memberId: string, input: UpdateTeamMemberInput, actor: Actor) => {
  // The owner who does this always stays an owner who can sign in, so a store never ends up without one.
  if (memberId === actor.userId) throw new ApiError(400, "You cannot change your own level or switch yourself off. Another owner can do it.");

  const member = await UserModel.findOne({ _id: memberId, ...teamOf(storeId) });
  if (!member) throw new ApiError(404, "This person is not in your team");
  if (input.isActive && !member.isActive) await assertStaffLimitNotReached(storeId);

  const before = { staffTier: member.staffTier, isActive: member.isActive };
  Object.assign(member, input);
  await member.save();
  if (!member.isActive) await endSessions(member.id);

  const [actorEmail, store] = await Promise.all([resolveActorEmail(actor), StoreModel.findById(storeId).select("slug")]);
  await recordAuditLog({
    action: "store.admin_updated",
    actorId: actor.userId,
    actorEmail,
    storeId,
    storeSlug: store?.slug,
    metadata: { targetAdminEmail: member.email, before, after: { staffTier: member.staffTier, isActive: member.isActive }, ...viaPlatform(actor) }
  });
  return member.toSafeUser();
};

export const helpWithSecondStep = async (storeId: string, memberId: string, actor: Actor) => {
  if (memberId === actor.userId) throw new ApiError(400, "Switch off your own second step on the page about your sign-in.");
  return { member: await removeSecondStep(storeId, memberId, actor) };
};

export const giveNewPassword = async (storeId: string, memberId: string, actor: Actor) => {
  if (memberId === actor.userId) throw new ApiError(400, "Change your own password on the page My password.");
  const { admin, newPassword, emailed } = await resetStoreAdminPassword(storeId, memberId, actor);
  return { member: admin, password: newPassword, emailed };
};
