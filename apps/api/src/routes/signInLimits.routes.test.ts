import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { ApiError } from "../utils/api-error.js";

/** Tries to guess a password the way an attacker would: with a made-up address, and from many computers. */
vi.mock("../services/auth.service.js", () => ({
  loginUser: async () => {
    throw new ApiError(401, "Invalid email or password");
  },
  registerUser: async () => ({})
}));
vi.mock("../models/store.model.js", async (original) => ({ ...(await original<object>()), StoreModel: { findOne: () => ({ select: async () => null }) } }));

let server: Server;
let base = "";

beforeAll(async () => {
  vi.stubEnv("TRUST_PROXY", "true");
  const { createApp } = await import("../app.js");
  server = createApp().listen(0);
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}, 60_000);

afterAll(() => {
  vi.unstubAllEnvs();
  return new Promise((done) => server.close(done));
});

const guess = async (email: string, addresses: string, slug = "shop") =>
  (
    await fetch(`${base}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-forwarded-for": addresses, "x-store-slug": slug },
      body: JSON.stringify({ email, password: "a-guess" })
    })
  ).status;

it("counts one computer, even when it makes up a new address every time", async () => {
  // The proxy adds the real address at the end; everything before it came from the visitor.
  const answers = [];
  for (let n = 1; n <= 21; n += 1) answers.push(await guess(`somebody-${n}@example.invalid`, `10.0.0.${n}, 203.0.113.5`));
  expect(answers.slice(0, 20).every((status) => status === 401)).toBe(true);
  expect(answers[20]).toBe(429);
});

it("counts one account, even when many computers guess together or name other stores", async () => {
  const answers = [];
  for (let n = 1; n <= 31; n += 1) answers.push(await guess(n % 2 ? "owner@example.invalid" : " Owner@Example.invalid ", `198.51.100.${n}`, `shop-${n}`));
  expect(answers.slice(0, 30).every((status) => status === 401)).toBe(true);
  expect(answers[30]).toBe(429);
  expect(await guess("another-owner@example.invalid", "198.51.100.99")).toBe(401);
});
