import { beforeEach, describe, expect, it, vi } from "vitest";
import { env } from "../config/env.js";
import { publicLogin } from "../config/public-login.js";
import { UserModel } from "../models/user.model.js";
import { changePassword, loginUser } from "./auth.service.js";

const person = (role: string, password: string) => ({
  role,
  isActive: true,
  storeId: null,
  comparePassword: async (given: string) => given === password,
  save: async () => undefined,
  toSafeUser: () => ({ id: "665f1a2b3c4d5e6f7a8b9c01", role, storeId: null })
});

const signIn = (user: ReturnType<typeof person>, password: string) => {
  return signInAs([user], password);
};

const signInAs = (found: Array<ReturnType<typeof person>>, password: string, fromStore = false) => {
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

describe("choosing a new password", () => {
  const change = (currentPassword: string, password: string) => {
    const user = { ...person("store_admin", "the old password"), password: "", passwordChangedAt: null as Date | null, save: vi.fn(async () => undefined) };
    vi.spyOn(UserModel, "findById").mockReturnValue({ select: () => ({ setOptions: async () => user }) } as never);
    return { user, result: changePassword("665f1a2b3c4d5e6f7a8b9c01", { currentPassword, password }) };
  };

  it("saves it, ends the other sessions and keeps this one", async () => {
    const { user, result } = change("the old password", "a new password");
    await expect(result).resolves.toHaveProperty("token");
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
