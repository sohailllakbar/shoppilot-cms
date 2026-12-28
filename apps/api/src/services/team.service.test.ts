import { beforeEach, describe, expect, it, vi } from "vitest";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { addTeamMemberSchema, updateTeamMemberSchema } from "../validations/team.validation.js";
import * as sessions from "./adminSession.service.js";
import * as auditLog from "./audit-log.service.js";
import * as planLimit from "./plan-limit.service.js";
import * as stores from "./store.service.js";
import { giveNewPassword, updateTeamMember } from "./team.service.js";

const storeId = "665f1a2b3c4d5e6f7a8b9c0d";
const owner = { userId: "665f1a2b3c4d5e6f7a8b9c05" };
const helperId = "665f1a2b3c4d5e6f7a8b9c03";

const helper = (values: object = {}) => {
  const member = { id: helperId, email: "helper@example.invalid", staffTier: "staff", isActive: true, save: vi.fn(async () => undefined), toSafeUser: () => ({ staffTier: member.staffTier, isActive: member.isActive }), ...values };
  return member;
};
const setUp = (member: ReturnType<typeof helper> | null) => {
  const findOne = vi.spyOn(UserModel, "findOne").mockReturnValue(Promise.resolve(member) as never);
  vi.spyOn(UserModel, "findById").mockReturnValue({ select: () => ({ setOptions: async () => ({ email: "owner@example.invalid" }) }) } as never);
  vi.spyOn(StoreModel, "findById").mockReturnValue({ select: async () => ({ slug: "my-shop" }) } as never);
  const limit = vi.spyOn(planLimit, "assertStaffLimitNotReached").mockResolvedValue(undefined);
  const log = vi.spyOn(auditLog, "recordAuditLog").mockResolvedValue(undefined);
  const ended = vi.spyOn(sessions, "endSessions").mockResolvedValue(undefined);
  return { findOne, limit, log, ended };
};

describe("changing a helper", () => {
  beforeEach(() => void vi.restoreAllMocks());

  it("gives another level and writes down what it was", async () => {
    const member = helper();
    const { findOne, limit, log } = setUp(member);
    await expect(updateTeamMember(storeId, helperId, { staffTier: "manager" }, owner)).resolves.toEqual({ staffTier: "manager", isActive: true });
    expect(member.save).toHaveBeenCalledOnce();
    expect(limit).not.toHaveBeenCalled();
    // Only this store's own people, never a customer or the platform admin.
    expect(findOne).toHaveBeenCalledWith({ _id: helperId, storeId, role: { $in: ["super_admin", "store_admin"] } });
    expect(log).toHaveBeenCalledWith(expect.objectContaining({ action: "store.admin_updated", metadata: expect.objectContaining({ before: { staffTier: "staff", isActive: true }, after: { staffTier: "manager", isActive: true } }) }));
  });

  it("needs a free place to switch somebody on again, but not to switch them off", async () => {
    const { limit, ended } = setUp(helper());
    await updateTeamMember(storeId, helperId, { isActive: false }, owner);
    expect(limit).not.toHaveBeenCalled();
    expect(ended).toHaveBeenCalledWith(helperId);

    const away = helper({ isActive: false });
    setUp(away).limit.mockRejectedValue(new Error("the plan is full"));
    await expect(updateTeamMember(storeId, helperId, { isActive: true }, owner)).rejects.toThrow("the plan is full");
    expect(away.save).not.toHaveBeenCalled();
  });

  it("never touches the owner who does it, so one owner always stays", async () => {
    const { findOne } = setUp(helper({ staffTier: "owner" }));
    const reset = vi.spyOn(stores, "resetStoreAdminPassword");
    await expect(updateTeamMember(storeId, owner.userId, { staffTier: "viewer" }, owner)).rejects.toMatchObject({ statusCode: 400 });
    await expect(updateTeamMember(storeId, owner.userId, { isActive: false }, owner)).rejects.toMatchObject({ statusCode: 400 });
    await expect(giveNewPassword(storeId, owner.userId, owner)).rejects.toMatchObject({ statusCode: 400 });
    expect(findOne).not.toHaveBeenCalled();
    expect(reset).not.toHaveBeenCalled();
  });

  it("does not know people of another store", async () => {
    setUp(null);
    await expect(updateTeamMember(storeId, helperId, { isActive: false }, owner)).rejects.toMatchObject({ statusCode: 404 });
  });
});

describe("what an owner may send", () => {
  it("takes a name, an email and a level, and nothing else", () => {
    const body = { name: "Sana", email: " Sana@Example.com ", staffTier: "staff" };
    expect(addTeamMemberSchema.parse({ body }).body).toEqual({ ...body, email: "sana@example.com" });
    for (const wrong of [{ role: "platform_admin" }, { storeId }, { password: "chosen by me" }, { staffTier: "admin" }, { email: "sana" }, { name: "S" }]) {
      expect(addTeamMemberSchema.safeParse({ body: { ...body, ...wrong } }).success).toBe(false);
    }
  });

  it("changes the level and the switch, never the role, the store or the email", () => {
    const params = { id: helperId };
    expect(updateTeamMemberSchema.safeParse({ params, body: { staffTier: "viewer", isActive: false } }).success).toBe(true);
    for (const body of [{}, { role: "super_admin" }, { email: "new@example.com" }, { storeId }, { isActive: "no" }]) expect(updateTeamMemberSchema.safeParse({ params, body }).success).toBe(false);
  });
});
