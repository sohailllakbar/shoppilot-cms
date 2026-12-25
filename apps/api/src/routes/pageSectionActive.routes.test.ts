import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import express from "express";
import { afterAll, beforeAll, expect, it, vi } from "vitest";

/** The storefront's home page question: which sections to show, and which types the owner has ever saved. */
const asked: Record<string, unknown> = {};
vi.mock("../models/pageSection.model.js", async (original) => ({
  ...(await original<object>()),
  PageSectionModel: {
    find: (filter: unknown) => {
      asked.find = filter;
      return { populate: () => ({ sort: async () => [{ type: "product_grid", title: "New Arrivals" }] }) };
    },
    distinct: async (field: string, filter: unknown) => {
      asked.distinct = [field, filter];
      return ["product_grid", "newsletter"];
    }
  }
}));

let server: Server;
let base = "";

beforeAll(async () => {
  const { pageSectionRoutes } = await import("./pageSection.routes.js");
  const app = express();
  app.use("/api/page-sections", pageSectionRoutes);
  server = app.listen(0);
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}, 60_000);

afterAll(() => new Promise((done) => server.close(done)));

it("gives only visible sections, and names hidden types too", async () => {
  const answer = (await (await fetch(`${base}/api/page-sections/active?pageKey=HOME`)).json()) as { data: { sections: unknown[]; savedTypes: string[] } };

  expect(answer.data.sections).toHaveLength(1);
  expect(answer.data.savedTypes).toEqual(["product_grid", "newsletter"]);
  expect(asked.find).toEqual({ pageKey: "home", isActive: true });
  expect(asked.distinct).toEqual(["type", { pageKey: "home" }]);
});
