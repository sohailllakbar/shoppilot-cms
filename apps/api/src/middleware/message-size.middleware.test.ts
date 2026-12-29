import express from "express";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { logger } from "../utils/logger.js";
import { errorMiddleware } from "./error.middleware.js";
import { hasTooManyValues, mostValues, refuseTooManyValues } from "./message-size.middleware.js";
import { validate } from "./validate.middleware.js";

const checked = vi.fn();
const app = express();
app.use(express.json({ limit: "1mb" }));
app.use(refuseTooManyValues);
app.post("/", validate(z.object({ body: z.object({ list: z.array(z.string().refine((word) => (checked(), word.length > 1))) }) })), (_req, res) => void res.json({ success: true }));
app.get("/:name", (_req, res) => void res.json({ success: true }));
app.use(errorMiddleware);
const server = app.listen(0);
beforeAll(() => new Promise<void>((resolve) => (server.listening ? resolve() : server.once("listening", resolve))));
afterAll(() => void server.close());

const address = () => `http://localhost:${(server.address() as AddressInfo).port}/`;
const send = async (body: string) => {
  const response = await fetch(address(), { method: "POST", headers: { "content-type": "application/json" }, body });
  return { status: response.status, answer: (await response.json()) as { message?: string; errors?: unknown[] } };
};

describe("hasTooManyValues", () => {
  it("counts every item and field on all levels", () => {
    const message = { a: [1, 2, 3], b: { c: [{ d: 1 }] } }; // a, b, 1, 2, 3, c, {}, d
    expect([7, 8, 9].map((most) => hasTooManyValues(message, most))).toEqual([true, false, false]);
    expect([undefined, null, "words", 5, {}, []].map((nothing) => hasTooManyValues(nothing, 0))).toEqual(Array(6).fill(false));
  });

  it("has room for the largest product the rules allow", () => {
    const fields = (count: number) => Object.fromEntries(Array.from({ length: count }, (_, i) => [`field${i}`, "x"]));
    const product = {
      ...fields(40),
      images: Array(200).fill("x"),
      attributes: Array(80).fill({ ...fields(14), measurement: fields(6) }),
      options: Array(12).fill({ ...fields(12), choices: Array(60).fill(fields(7)) }),
      variants: Array(300).fill({ ...fields(10), optionValues: Array(12).fill(fields(4)) })
    };
    expect(hasTooManyValues({ body: product }, 25_000)).toBe(true);
    expect(hasTooManyValues({ body: product })).toBe(false);
  });

  it("does not fall over a message that goes very deep", () => {
    expect(hasTooManyValues(JSON.parse("[".repeat(5_000) + "]".repeat(5_000)))).toBe(false);
  });
});

describe("a message to the API", () => {
  it("is refused before anything looks at its items", async () => {
    const { status, answer } = await send(JSON.stringify({ list: Array(mostValues + 1).fill(0) }));
    expect(status).toBe(413);
    expect(answer.message).toMatch(/smaller parts/);
    expect(checked).not.toHaveBeenCalled();
  });

  it("names the first mistakes of a long list, not thousands", async () => {
    const { status, answer } = await send(JSON.stringify({ list: Array(5_000).fill(0) }));
    expect(status).toBe(400);
    expect(answer.errors).toHaveLength(100);
  });

  it("that is broken or too large is the sender's mistake, not ours, and does not fill the log", async () => {
    const log = vi.spyOn(logger, "error").mockImplementation(() => undefined);
    expect(await send('{"list":')).toMatchObject({ status: 400, answer: { message: expect.stringMatching(/could not read/) } });
    expect(await send(JSON.stringify({ list: ["a".repeat(1_100_000)] }))).toMatchObject({ status: 413, answer: { message: expect.stringMatching(/smaller parts/) } });
    expect((await fetch(`${address()}%E0%A4%A`)).status).toBe(400);
    expect(log).not.toHaveBeenCalled();
    log.mockRestore();
  });
});
