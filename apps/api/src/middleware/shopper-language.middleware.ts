import type { RequestHandler } from "express";
import { setTenantContext } from "../context/tenant-context.js";
import { wordsForAnswer } from "../services/ownWords.service.js";
import { logger } from "../utils/logger.js";
import { readLanguage } from "../utils/shop-language.js";

/**
 * `?_lang=ur`: the shopper reads the shop in its second language. The answer stays as it is, and brings the
 * owner's translations of its texts along as `words`. The store puts them into the page.
 */
export const shopperLanguage: RequestHandler = (req, res, next) => {
  const language = readLanguage(req.query._lang);
  delete req.query._lang;
  if (!language) return next();
  setTenantContext({ language });

  const send = res.json.bind(res);
  res.json = (body: { data?: unknown } | null) => {
    if (!body?.data || res.statusCode >= 400) return send(body);
    wordsForAnswer(body.data, language)
      .catch((error: unknown) => {
        // The page in the first language is better than none.
        logger.warn("The words of a second language could not be read", { error: error instanceof Error ? error.message : String(error) });
        return {};
      })
      .then((words) => send(Object.keys(words).length ? { ...body, words } : body))
      .catch(next);
    return res;
  };
  return next();
};
