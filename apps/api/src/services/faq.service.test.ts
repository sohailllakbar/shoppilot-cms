import { beforeEach, expect, it, vi } from "vitest";
import { FAQModel } from "../models/faq.model.js";
import { createFAQ } from "./faq.service.js";

const taken = new Set(["how-long-does-delivery-take"]);
const slugOf = async (input: { question: string; slug?: string }) => ((await createFAQ({ answer: "Two days.", ...input } as never, "u1")) as unknown as { slug: string }).slug;

beforeEach(() => {
  vi.restoreAllMocks();
  vi.spyOn(FAQModel, "exists").mockImplementation(((filter: { slug: string }) => Promise.resolve(taken.has(filter.slug) ? { _id: "x" } : null)) as never);
  vi.spyOn(FAQModel, "findOne").mockImplementation(((filter: { slug: string }) => Promise.resolve(taken.has(filter.slug) ? { _id: "x" } : null)) as never);
  vi.spyOn(FAQModel, "create").mockImplementation(((faq: object) => Promise.resolve(faq)) as never);
});

it("a question gets an address from its words", async () => {
  await expect(slugOf({ question: "Can I pay when it arrives?" })).resolves.toBe("can-i-pay-when-it-arrives");
});

it("a question in Urdu, or the same one again, is no mistake of the owner", async () => {
  await expect(slugOf({ question: "کیا یہ اصلی ہے؟" })).resolves.toMatch(/^question-[0-9a-f]{8}$/);
  await expect(slugOf({ question: "How long does delivery take?" })).resolves.toMatch(/^how-long-does-delivery-take-[0-9a-f]{8}$/);
});

it("an address that somebody chose must be free", async () => {
  await expect(slugOf({ question: "New one", slug: "how-long-does-delivery-take" })).rejects.toMatchObject({ statusCode: 409 });
});
