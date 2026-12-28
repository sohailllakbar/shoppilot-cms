import type { Request, RequestHandler } from "express";
import { getTenantContext } from "../context/tenant-context.js";
import { sendReadyJson, type ReadyJson } from "./compress-json.middleware.js";

// What every shopper sees the same. Carts, orders, delivery, tax and staff pages are never kept.
const sharedPaths =
  /^\/api\/(settings|navigation(\/active)?|categories(\/slug\/[^/]+)?|collections(\/slug\/[^/]+)?|products(\/filters|\/slug\/[^/]+)?|banners(\/active)?|page-sections(\/active)?|pages(\/slug\/[^/]+)?|articles(\/slug\/[^/]+)?|faqs(\/active)?|offers\/sets|finder(\/products)?|reviews\/(testimonials|product\/[^/]+)|seo\/(page|product-feed|sitemap)|cms\/announcement-bar|cms\/public\/.+)\/?$/;

// Sent by shoppers all day, and change nothing that other shoppers see. Not checkout: an order lowers the stock.
const privateWrites = /^\/api\/(auth|cart|wishlist|newsletter|contact|notifications|orders\/track|stock-requests|coupons\/validate|tax|uploads)(\/|$)/;

// These change how many pieces are left, and nothing else that shoppers see.
const stockWrites = /^\/api\/(checkout|orders)(\/|$)/;
const hasNoStock = /^\/api\/(settings|navigation|categories|banners|pages|faqs|cms\/announcement-bar|reviews\/testimonials)(\/|$)/;

const keepMs = 60 * 1000;
const maxAnswers = 500;
const maxCharacters = 300_000;

// One for each cache, so changes that do not come from a request can clear them too.
const forgetters = new Set<(storeId: string | null, onlyStock?: boolean) => void>();

/** For changes made by the server itself, such as a sale that starts at midnight. */
export const forgetPublicAnswers = (storeId: string) => {
  for (const forget of forgetters) forget(storeId);
};

type Answer = { ready: ReadyJson; storeId: string | null; readAt: number; hasNoStock: boolean };

/**
 * Keeps public answers in memory for a minute, so shoppers do not wait for the database each time.
 * Saving anything, or placing an order, forgets that store's answers before the reply is sent, so an
 * owner sees a change at once. With several API instances, the others follow within the minute.
 *
 * Shoppers who ask for the same thing while it is being read wait for that one answer. Without this, a
 * hundred of them would all ask the database after each order.
 */
export const createPublicCache = (now: () => number = Date.now): RequestHandler => {
  const answers = new Map<string, Answer>();
  /** What is being read right now, with those who wait for it. */
  const reading = new Map<string, Array<(answer: Answer | null) => void>>();
  let changes = 0;

  const forget = (storeId: string | null, onlyStock = false) => {
    changes += 1;
    // Who asks from now on must not get an answer from before the change.
    reading.clear();
    for (const [key, answer] of answers) {
      if ((!storeId || !answer.storeId || answer.storeId === storeId) && !(onlyStock && answer.hasNoStock)) answers.delete(key);
    }
  };

  forgetters.add(forget);

  // A signed-in request may see more than a shopper does. Searches and wishlists are too varied to be worth keeping.
  const canShare = (req: Request) => req.method === "GET" && !req.headers.authorization && !("search" in req.query) && !("ids" in req.query) && sharedPaths.test(req.path);

  return (req, res, next) => {
    const sendJson = res.json.bind(res);

    if (req.method !== "GET" && req.method !== "HEAD") {
      if (!privateWrites.test(req.path)) {
        res.json = (body: unknown) => {
          // A refused request changed nothing. One that broke half-way may have.
          if (res.statusCode < 400 || res.statusCode >= 500) forget(getTenantContext()?.storeId ?? null, stockWrites.test(req.path));
          return sendJson(body);
        };
      }
      next();
      return;
    }

    if (!canShare(req)) {
      next();
      return;
    }

    const key = `${String(req.headers["x-store-slug"] ?? "")} ${req.originalUrl}`;
    const known = answers.get(key);
    const sendKept = (answer: Answer) => void sendReadyJson(req, res, answer.ready).catch(next);
    if (known && now() - known.readAt < keepMs) return sendKept(known);
    const others = reading.get(key);
    // When that one gets no answer, everybody asks for themselves.
    if (others) return void others.push((answer) => (answer ? sendKept(answer) : next()));

    const waiting: Array<(answer: Answer | null) => void> = [];
    reading.set(key, waiting);
    const tellOthers = (answer: Answer | null) => {
      if (reading.get(key) === waiting) reading.delete(key);
      waiting.splice(0).forEach((tell) => tell(answer));
    };
    res.on("close", () => tellOthers(null));

    const changesBefore = changes;
    res.json = (body: unknown) => {
      if (res.statusCode !== 200) {
        tellOthers(null);
        return sendJson(body);
      }
      const answer = { ready: { text: JSON.stringify(body) }, storeId: getTenantContext()?.storeId ?? null, readAt: now(), hasNoStock: hasNoStock.test(req.path) };
      // Something was saved while this was being read, so it may already be old.
      if (changes === changesBefore && answer.ready.text.length <= maxCharacters) {
        answers.delete(key);
        if (answers.size >= maxAnswers) answers.delete(answers.keys().next().value!);
        answers.set(key, answer);
      }
      tellOthers(answer);
      sendKept(answer);
      return res;
    };
    next();
  };
};
