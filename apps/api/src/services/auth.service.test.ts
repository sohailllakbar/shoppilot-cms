import { beforeEach, describe, expect, it, vi } from "vitest";
import { env } from "../config/env.js";
import { publicLogin } from "../config/public-login.js";
import { AdminSessionModel } from "../models/adminSession.model.js";
import { PushDeviceModel } from "../models/pushDevice.model.js";
import { UserModel } from "../models/user.model.js";
import { readSignInTicket, verifyAuthToken } from "../utils/jwt.js";
import { changePassword, finishLogin, loginUser } from "./auth.service.js";

const id = "665f1a2b3c4d5e6f7a8b9c01";
const sessionId = "665f1a2b3c4d5e6f7a8b9c02";

/** The list of devices, without a database. */
const useFakeSessions = () => {
  const done = { setOptions: async () => ({ modifiedCount: 1, deletedCount: 1 }) };
  const none = { setOptions: () => ({ sort: () => ({ skip: () => ({ select: () => ({ lean: async () => [] }) }) }) }) };
  vi.spyOn(UserModel, "updateOne").mockReturnValue(done as never);
  vi.spyOn(AdminSessionModel, "find").mockReturnValue(none as never);
  vi.spyOn(PushDeviceModel, "deleteMany").mockReturnValue(done as never);
  return {
    opened: vi.spyOn(AdminSessionModel, "create").mockResolvedValue({ _id: sessionId } as never),
    ended: vi.spyOn(AdminSessionModel, "deleteMany").mockReturnValue(done as never)
  };
};

const person = (role: string, password: string) => ({
  id,
  role,
  isActive: true,
  storeId: null,
  secondStepSince: null as Date | null,
  comparePassword: async (given: string) => given === password,
  save: async () => undefined,
  toSafeUser: () => ({ id, role, storeId: null })
});

const signIn = (user: ReturnType<typeof person>, password: string) => {
  return signInAs([user], password);
};

const signInAs = (found: Array<ReturnType<typeof person>>, password: string, fromStore = false) => {
  useFakeSessions();
  vi.spyOn(UserModel, "find").mockReturnValue({ select: () => ({ setOptions: async () => found }) } as never);
  return loginUser({ email: "admin@example.com", password }, fromStore);
};

describe("the password that was in the public code", () => {
  beforeEach(() => void vi.restoreAllMocks());

  it("does not open the platform in production", async () => {
    vi.spyOn(env, "nodeEnv", "get" as never).mockReturnValue("production" as never);
    await expect(signIn(person("platform_admin", publicLogin.password), publicLogin.password)).rejects.toMatchObject({ statusCode: 403 });
    await expect(signIn(person("platform_admin", "a password of my own"), "a password of my own")).resolves.toHaveProperty("token");
  });

  it("is an ordinary wrong password for everybody else", async () => {
    await expect(signIn(person("platform_admin", "a password of my own"), publicLogin.password)).rejects.toMatchObject({ statusCode: 401 });
  });
});

describe("a helper who is also a customer of the store", () => {
  const both = () => [person("customer", "password for shopping"), person("store_admin", "password for work")];

  it("is let in to the account whose password it is", async () => {
    await expect(signInAs(both(), "password for work")).resolves.toMatchObject({ user: { role: "store_admin" } });
    await expect(signInAs(both(), "password for shopping")).resolves.toMatchObject({ user: { role: "customer" } });
    await expect(signInAs(both(), "neither of them")).rejects.toMatchObject({ statusCode: 401 });
    await expect(signInAs([], "nobody at all")).rejects.toMatchObject({ statusCode: 401 });
  });

  it("gets the account of the place they are at when both passwords are the same", async () => {
    const same = [person("customer", "one password"), person("store_admin", "one password")];
    await expect(signInAs(same, "one password")).resolves.toMatchObject({ user: { role: "store_admin" } });
    await expect(signInAs(same, "one password", true)).resolves.toMatchObject({ user: { role: "customer" } });
  });
});

describe("the token somebody gets", () => {
  it("belongs to one device for people who work in the admin, and is a simple one for shoppers", async () => {
    const staff = await signIn(person("store_admin", "for work"), "for work");
    expect(verifyAuthToken((staff as { token: string }).token)).toMatchObject({ userId: id, sessionId });
    const shopper = await signInAs([person("customer", "for shopping")], "for shopping", true);
    expect(verifyAuthToken((shopper as { token: string }).token).sessionId).toBeUndefined();
  });
});

describe("the second step", () => {
  beforeEach(() => void vi.restoreAllMocks());

  const careful = () => ({ ...person("store_admin", "for work"), secondStepSince: new Date() });

  it("asks for a code instead of letting somebody in", async () => {
    const first = await signIn(careful(), "for work");
    expect(first).toEqual({ needsCode: true, ticket: expect.any(String) });
    const { ticket } = first as { ticket: string };
    expect(readSignInTicket(ticket)?.userId).toBe(id);
    expect(() => verifyAuthToken(ticket)).toThrow();
    expect(AdminSessionModel.create).not.toHaveBeenCalled();
  });

  it("does not say so to somebody with a wrong password", async () => {
    await expect(signIn(careful(), "a guess")).rejects.toMatchObject({ statusCode: 401 });
  });

  it("has no way around it through the store", async () => {
    await expect(signInAs([careful()], "for work", true)).rejects.toMatchObject({ statusCode: 403 });
  });

  it("takes no ticket that is made up, or from before a new password", async () => {
    await expect(finishLogin({ ticket: "x".repeat(40), code: "123456" })).rejects.toMatchObject({ statusCode: 401 });
    const { ticket } = (await signIn(careful(), "for work")) as { ticket: string };
    const changed = { ...careful(), passwordChangedAt: new Date(Date.now() + 5000) };
    vi.spyOn(UserModel, "findById").mockReturnValue({ select: () => ({ setOptions: async () => changed }) } as never);
    await expect(finishLogin({ ticket, code: "123456" })).rejects.toMatchObject({ statusCode: 401 });
  });
});

describe("choosing a new password", () => {
  const change = (currentPassword: string, password: string) => {
    const user = { ...person("store_admin", "the old password"), password: "", passwordChangedAt: null as Date | null, save: vi.fn(async () => undefined) };
    const { ended } = useFakeSessions();
    vi.spyOn(UserModel, "findById").mockReturnValue({ select: () => ({ setOptions: async () => user }) } as never);
    return { user, ended, result: changePassword("665f1a2b3c4d5e6f7a8b9c01", { currentPassword, password }) };
  };

  it("saves it, ends the other sessions and keeps this one", async () => {
    const { user, ended, result } = change("the old password", "a new password");
    await expect(result).resolves.toHaveProperty("token");
    expect(ended).toHaveBeenCalledWith({ user: id });
    expect(user.password).toBe("a new password");
    expect(user.passwordChangedAt).toBeInstanceOf(Date);
    expect(user.save).toHaveBeenCalledOnce();
  });

  it.each([
    ["a wrong password", "not the old one", "a new password"],
    ["the same password", "the old password", "the old password"],
    ["the public password", "the old password", publicLogin.password]
  ])("refuses %s", async (_name, current, next) => {
    const { user, result } = change(current, next);
    await expect(result).rejects.toMatchObject({ statusCode: 400 });
    expect(user.save).not.toHaveBeenCalled();
  });
});
