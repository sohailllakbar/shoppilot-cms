import { readFileSync, writeFileSync } from "node:fs";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import type { Express, RequestHandler } from "express";
import { afterAll, beforeAll, expect, it, vi } from "vitest";

/**
 * Knocks on every address of the API as nobody, a customer, each staff role and the platform admin, and
 * writes down who gets past the door. The answers must be the ones in access.routes.txt, so a new
 * address, or a changed rule, always shows up as a line somebody has to read and agree with.
 *
 * After a change you agree with:  UPDATE_ACCESS=1 pnpm --filter @shoppilot/api exec vitest run src/routes/access.routes.test.ts
 */
const storeId = "665f1a2b3c4d5e6f7a8b9c0d";
const people = {
  customer: { id: "665f1a2b3c4d5e6f7a8b9c01", role: "customer", staffTier: null, storeId },
  viewer: { id: "665f1a2b3c4d5e6f7a8b9c02", role: "store_admin", staffTier: "viewer", storeId },
  staff: { id: "665f1a2b3c4d5e6f7a8b9c03", role: "store_admin", staffTier: "staff", storeId },
  manager: { id: "665f1a2b3c4d5e6f7a8b9c04", role: "store_admin", staffTier: "manager", storeId },
  owner: { id: "665f1a2b3c4d5e6f7a8b9c05", role: "store_admin", staffTier: "owner", storeId },
  platform: { id: "665f1a2b3c4d5e6f7a8b9c06", role: "platform_admin", staffTier: null, storeId: null }
} as const;

vi.mock("../models/user.model.js", async (original) => ({
  ...(await original<object>()),
  UserModel: {
    findById: (id: string) => ({
      select: () => ({
        setOptions: async () => {
          const person = Object.values(people).find((item) => item.id === id);
          return person && { ...person, email: "somebody@example.invalid", isActive: true };
        }
      })
    })
  }
}));
vi.mock("../models/store.model.js", async (original) => ({
  ...(await original<object>()),
  StoreModel: { findById: () => ({ select: async () => ({ status: "active" }) }), findOne: () => ({ select: async () => ({ _id: storeId }) }) }
}));
vi.mock("../services/audit-log.service.js", async (original) => ({ ...(await original<object>()), recordAuditLog: async () => undefined }));

type Layer = { name: string; handle: RequestHandler & { stack?: Layer[] }; regexp: RegExp; route?: { path: string | string[]; methods: Record<string, boolean>; stack: Array<{ handle: RequestHandler }> } };
const reached: RequestHandler = (_req, res) => void res.status(204).end();

/** Every address, with the work behind it replaced by "you got in": this test is only about the door. */
const collectAddresses = (app: Express) => {
  const addresses: Array<{ method: string; path: string }> = [];
  const walk = (layers: Layer[], prefix: string) => {
    for (const layer of layers) {
      if (layer.route) {
        layer.route.stack.at(-1)!.handle = reached;
        for (const method of Object.keys(layer.route.methods)) {
          for (const path of [layer.route.path].flat()) addresses.push({ method: method.toUpperCase(), path: `${prefix}${path}`.replace(/\/$/, "") });
        }
      } else if (layer.handle.stack) {
        const own = layer.regexp.source.replace("^", "").replace("\\/?(?=\\/|$)", "").replaceAll("\\/", "/").replaceAll("\\-", "-");
        walk(layer.handle.stack, prefix + own);
      }
    }
  };
  walk((app as unknown as { _router: { stack: Layer[] } })._router.stack, "");
  return addresses;
};

let server: Server;
let table: string[] = [];

beforeAll(async () => {
  const { createApp } = await import("../app.js");
  const { signAuthToken } = await import("../utils/jwt.js");
  const app = createApp();
  const addresses = collectAddresses(app);
  server = app.listen(0);
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  const knock = async ({ method, path }: { method: string; path: string }, token?: string) => {
    const response = await fetch(base + path.replace(/:\w+/g, "665f1a2b3c4d5e6f7a8b9caa"), { method, headers: { "x-store-slug": "a-store", ...(token ? { authorization: `Bearer ${token}` } : {}) } });
    await response.arrayBuffer();
    // Anything else, such as "a field is missing", is already behind the door.
    return response.status !== 401 && response.status !== 403;
  };
  const tokens = Object.entries(people).map(([name, person]) => [name, signAuthToken({ userId: person.id, role: person.role, storeId: person.storeId })] as const);

  for (const address of addresses) {
    const answers = await Promise.all([knock(address), ...tokens.map(([, token]) => knock(address, token))]);
    const names = ["everybody", ...tokens.map(([name]) => name)].filter((_name, index) => answers[index]);
    table.push(`${address.method.padEnd(6)} ${address.path.padEnd(58)} ${names.includes("everybody") ? "everybody" : names.join(" ") || "nobody"}`);
  }
  table = table.sort((a, b) => a.slice(7).localeCompare(b.slice(7)) || a.localeCompare(b));
}, 60_000);

afterAll(() => new Promise((done) => server.close(done)));

it("lets in exactly the people written down in access.routes.txt", () => {
  const file = new URL("./access.routes.txt", import.meta.url);
  if (process.env.UPDATE_ACCESS) writeFileSync(file, `${table.join("\n")}\n`);
  expect(table).toEqual(readFileSync(file, "utf8").trim().split(/\r?\n/));
});
