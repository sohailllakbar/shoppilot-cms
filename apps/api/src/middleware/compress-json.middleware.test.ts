import express from "express";
import type { AddressInfo } from "node:net";
import { get } from "node:http";
import { gunzipSync } from "node:zlib";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { compressJson } from "./compress-json.middleware.js";

const list = { items: Array.from({ length: 200 }, (_, i) => ({ name: `سوٹ ${i}` })) };
const app = express();
app.use(compressJson);
app.get("/list", (_req, res) => void res.status(201).json(list));
app.get("/small", (_req, res) => void res.json({ ok: true }));
const server = app.listen(0);
beforeAll(() => new Promise<void>((resolve) => (server.listening ? resolve() : server.once("listening", resolve))));
afterAll(() => void server.close());

// node:http, because fetch would unpack the answer before the test sees it.
const ask = (path: string, encoding?: string) =>
  new Promise<{ status?: number; encoding?: string; type?: string; body: Buffer }>((resolve, reject) => {
    get({ port: (server.address() as AddressInfo).port, path, headers: encoding ? { "accept-encoding": encoding } : {} }, (res) => {
      const parts: Buffer[] = [];
      res.on("data", (part: Buffer) => parts.push(part)).on("end", () => resolve({ status: res.statusCode, encoding: res.headers["content-encoding"], type: res.headers["content-type"], body: Buffer.concat(parts) }));
    }).on("error", reject);
  });

describe("compressJson", () => {
  it("sends a large answer compressed, with the same content, status and type", async () => {
    const answer = await ask("/list", "gzip, br");
    expect(answer).toMatchObject({ status: 201, encoding: "gzip", type: "application/json; charset=utf-8" });
    expect(JSON.parse(gunzipSync(answer.body).toString("utf8"))).toEqual(list);
    expect(answer.body.length).toBeLessThan(JSON.stringify(list).length / 3);
  });

  it("leaves small answers alone, and browsers that did not ask for it", async () => {
    expect((await ask("/small", "gzip")).encoding).toBeUndefined();
    for (const encoding of [undefined, "identity", "gzip;q=0"]) {
      const answer = await ask("/list", encoding);
      expect(answer.encoding).toBeUndefined();
      expect(JSON.parse(answer.body.toString("utf8"))).toEqual(list);
    }
  });
});
