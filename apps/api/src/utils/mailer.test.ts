import { beforeEach, expect, it, vi } from "vitest";

const sendMail = vi.hoisted(() => vi.fn());
vi.mock("nodemailer", () => ({ default: { createTransport: () => ({ sendMail }) } }));
vi.mock("../config/env.js", () => ({ env: { nodeEnv: "test", smtpHost: "mail.shop.pk", smtpPort: 587, smtpFrom: "shop@shop.pk" } }));

const { sendEmail } = await import("./mailer.js");
const mail = { subject: "Hello", html: "<p>Hello</p>", text: "Hello" };

beforeEach(() => void sendMail.mockReset().mockResolvedValue({}));

it.each(["owner@demo.example.com", "ayesha@example.com", "a@b.example", "x@verify.invalid", "me@shop.test", "root@localhost"])("sends nothing to %s, an address that never belongs to anybody", async (to) => {
  await expect(sendEmail({ to, ...mail })).resolves.toBe(false);
  expect(sendMail).not.toHaveBeenCalled();
});

it.each(["ayesha@gmail.com", "info@myexample.com", "hello@contest.pk", "sales@example.pk"])("sends to %s", async (to) => {
  await expect(sendEmail({ to, ...mail })).resolves.toBe(true);
  expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({ to, from: "shop@shop.pk" }));
});
