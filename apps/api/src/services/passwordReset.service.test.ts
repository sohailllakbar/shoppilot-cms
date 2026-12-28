import { beforeEach, describe, expect, it, vi } from "vitest";

const query = <T>(value: T) => ({
  select: () => query(value),
  setOptions: () => Promise.resolve(value)
});

const users = { findOne: vi.fn(), updateOne: vi.fn(), findOneAndUpdate: vi.fn() };
const sendEmail = vi.fn();

vi.mock("../config/env.js", () => ({ env: { storefrontUrl: "https://{slug}.example.com/", nodeEnv: "test" } }));
vi.mock("../models/user.model.js", () => ({ UserModel: users }));
vi.mock("../models/store.model.js", () => ({
  StoreModel: { findById: () => ({ select: () => Promise.resolve({ status: "active", name: "Demo", slug: "demo" }) }) }
}));
const settings = { current: null as Record<string, string> | null };
vi.mock("../models/settings.model.js", () => ({ SettingsModel: { findOne: () => ({ select: () => ({ lean: () => Promise.resolve(settings.current) }) }) } }));
vi.mock("../utils/mailer.js", () => ({ sendEmail }));
vi.mock("../utils/logger.js", () => ({ logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }));

const { requestPasswordReset, resetPassword } = await import("./passwordReset.service.js");
const { tenantContextStorage } = await import("../context/tenant-context.js");

beforeEach(() => {
  vi.clearAllMocks();
  settings.current = null;
  users.updateOne.mockReturnValue(query({}));
  sendEmail.mockResolvedValue(true);
});

describe("requestPasswordReset", () => {
  it("sends nothing for an email with no account", async () => {
    users.findOne.mockReturnValue(query(null));
    await requestPasswordReset("nobody@example.com", "store-1");
    expect(sendEmail).not.toHaveBeenCalled();
    expect(users.updateOne).not.toHaveBeenCalled();
  });

  it("emails a link to the store's own address and stores only the token's hash", async () => {
    users.findOne.mockReturnValue(query({ _id: "u1", passwordResetExpiresAt: undefined }));
    await requestPasswordReset("jane@example.com", "store-1");

    const { text } = sendEmail.mock.calls[0]![0] as { text: string };
    const token = /https:\/\/demo\.example\.com\/reset-password#token=([\w-]+)/.exec(text)?.[1];
    expect(token).toBeTruthy();

    const update = users.updateOne.mock.calls[0]![1] as { passwordResetTokenHash: string };
    expect(update.passwordResetTokenHash).toMatch(/^[0-9a-f]{64}$/);
    expect(update.passwordResetTokenHash).not.toContain(token!);
  });

  it("writes in the language of the shopper, and leads back to the shop in it", async () => {
    settings.current = { language: "en", secondLanguage: "ur" };
    users.findOne.mockReturnValue(query({ _id: "u1", passwordResetExpiresAt: undefined }));
    await tenantContextStorage.run({ storeId: "store-1", role: null, userId: null, isPlatformAdmin: false, language: "ur" }, () => requestPasswordReset("jane@example.com", "store-1"));
    const { subject, text } = sendEmail.mock.calls[0]![0] as { subject: string; text: string };
    expect(subject).toBe("Demo کا پاس ورڈ دوبارہ بنائیں");
    expect(text).toContain("https://demo.example.com/ur/reset-password#token=");
  });

  it("does not send a second link straight away", async () => {
    users.findOne.mockReturnValue(query({ _id: "u1", passwordResetExpiresAt: new Date(Date.now() + 30 * 60 * 1000) }));
    await requestPasswordReset("jane@example.com", "store-1");
    expect(sendEmail).not.toHaveBeenCalled();
  });
});

describe("resetPassword", () => {
  it("rejects an unknown, used or expired token", async () => {
    users.findOneAndUpdate.mockReturnValue(query(null));
    await expect(resetPassword("x".repeat(43), "new-password-1")).rejects.toMatchObject({ statusCode: 400 });
  });

  it("saves the new password and records when it changed", async () => {
    const user = { password: "", passwordChangedAt: null as Date | null, save: vi.fn() };
    users.findOneAndUpdate.mockReturnValue(query(user));
    await resetPassword("x".repeat(43), "new-password-1");
    expect(user.password).toBe("new-password-1");
    expect(user.passwordChangedAt).toBeInstanceOf(Date);
    expect(user.save).toHaveBeenCalledOnce();
  });
});
