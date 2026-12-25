import { beforeEach, expect, it, vi } from "vitest";

const asked: string[] = [];
const answerNothing = (name: string) => ({
  find: () => {
    asked.push(name);
    const answer = { select: () => answer, sort: () => answer, limit: async () => [] };
    return answer;
  }
});
vi.mock("../models/product.model.js", () => ({ ProductModel: answerNothing("products") }));
vi.mock("../models/order.model.js", () => ({ OrderModel: answerNothing("orders") }));
vi.mock("../models/user.model.js", async (original) => ({ ...(await original<object>()), UserModel: answerNothing("customers") }));

const { globalSearch } = await import("./search.service.js");

beforeEach(() => void asked.splice(0));

it.each([
  ["owner", ["products", "orders", "customers"]],
  ["viewer", ["products", "orders", "customers"]],
  ["staff", ["orders"]],
  [null, ["orders"]]
] as const)("%s finds only what they may open", async (tier, allowed) => {
  await globalSearch("ayesha", tier);
  expect(asked).toEqual(allowed);
});
