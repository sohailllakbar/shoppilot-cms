import type { Request, RequestHandler } from "express";
import { getTenantContext } from "../context/tenant-context.js";

// What every shopper sees the same. Carts, orders, delivery, tax and staff pages are never kept.
const sharedPaths =
  /^\/api\/(settings|navigation(\/active)?|categories(\/slug\/[^/]+)?|collections(\/slug\/[^/]+)?|products(\/filters|\/slug\/[^/]+)?|banners(\/active)?|page-sections(\/active)?|pages(\/slug\/[^/]+)?|articles(\/slug\/[^/]+)?|faqs(\/active)?|offers\/sets|finder(\/products)?|reviews\/(testimonials|product\/[^/]+)|seo\/(page|product-feed|sitemap)|cms\/announcement-bar|cms\/public\/.+)\/?$/;

// Sent by shoppers all day, and change nothing that other shoppers see. Not checkout: an order lowers the stock.
const privateWrites = /^\/api\/(auth|cart|wishlist|newsletter|contact|notifications|orders\/track|stock-requests|coupons\/validate|tax|uploads)(\/|$)/;

const keepMs = 60 * 1000;
const maxAnswers = 500;
const maxCharacters = 300_000;

// One for each cache, so changes that do not come from a request can clear them too.
const forgetters = new Set<(storeId: string | null) => void>();

/** For changes made by the server itself, such as a sale that starts at midnight. */
export const forgetPublicAnswers = (storeId: string) => {
  for (const forget of forgetters) forget(storeId);
};

type Answer = { body: unknown; storeId: string | null; readAt: number };

/**
 * Keeps public answers in memory for a minute, so shoppers do not wait for the database each time.
 * Saving anything, or placing an order, forgets that store's answers before the reply is sent, so an
 * owner sees a change at once. With several API instances, the others follow within the minute.
 */
export const createPublicCache = (now: () => number = Date.now): RequestHandler => {
  const answers = new Map<string, Answer>();
  let changes = 0;

  const forget = (storeId: string | null) => {
    changes += 1;
    for (const [key, answer] of answers) {
      if (!storeId || !answer.storeId || answer.storeId === storeId) answers.delete(key);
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
          if (res.statusCode < 400 || res.statusCode >= 500) forget(getTenantContext()?.storeId ?? null);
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
    if (known && now() - known.readAt < keepMs) {
      sendJson(known.body);
      return;
    }

    const changesBefore = changes;
    res.json = (body: unknown) => {
      // Something was saved while this was being read, so it may already be old.
      if (res.statusCode === 200 && changes === changesBefore) {
        const text = JSON.stringify(body);
        if (text.length <= maxCharacters) {
          answers.delete(key);
          if (answers.size >= maxAnswers) answers.delete(answers.keys().next().value!);
          answers.set(key, { body: JSON.parse(text), storeId: getTenantContext()?.storeId ?? null, readAt: now() });
        }
      }
      return sendJson(body);
    };
    next();
  };
};
