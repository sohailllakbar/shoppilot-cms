import { randomBytes } from "node:crypto";
import { CompanySaysNo, type CompanyKeys, type NewPage, type PageNews, type PaymentCompany } from "../services/paymentCompanies.js";
import { isSignedBy, signMessage } from "../utils/signed-message.js";

/**
 * Plays a card company in tests. It is never in the list of a real server: only a test that calls `addCompany` has it,
 * because whoever can reach it pays without money.
 */
export const standInCompany = (id = "stand-in") => {
  type Page = NewPage & { pageId: string; news: PageNews; account: string; endsAt: Date };
  const pages = new Map<string, Page>();
  const how = {
    /** Nobody answers. */
    isDown: false,
    /** The page is made, but the answer gets lost on the way back. */
    losesAnswer: false,
    /** It does not want this payment. */
    saysNo: false,
    pageLastsMs: 30 * 60 * 1000,
    questions: 0
  };

  const ask = (keys: CompanyKeys) => {
    how.questions += 1;
    if (how.isDown) throw new Error("connect ETIMEDOUT");
    if (!keys.secret?.startsWith("key_")) throw new CompanySaysNo("unknown key");
  };
  const pageOf = (keys: CompanyKeys, pageId: string) => {
    ask(keys);
    const page = pages.get(pageId);
    if (!page || page.account !== keys.secret) throw new CompanySaysNo("no such page");
    return page;
  };

  const company: PaymentCompany = {
    id,
    name: "Stand-in Cards",
    provider: "other",
    keyFields: [
      { id: "secret", name: "Secret key", looksRight: /^key_(?:test|live)_\w{8,}$/ },
      { id: "messages", name: "Message key", looksRight: /^msg_\w{8,}$/ }
    ],
    tryKeys: async (keys) => {
      ask(keys);
      if (keys.secret!.endsWith("unknown")) throw new CompanySaysNo("unknown key");
      return { isTest: keys.secret!.startsWith("key_test_") };
    },
    openPage: async (keys, wanted) => {
      ask(keys);
      if (how.saysNo) throw new CompanySaysNo("amount too small");
      const before = [...pages.values()].find(({ reference, account }) => reference === wanted.reference && account === keys.secret);
      const pageId = before?.pageId ?? `page_${randomBytes(8).toString("hex")}`;
      if (!before) pages.set(pageId, { ...wanted, pageId, news: { state: "open" }, account: keys.secret!, endsAt: new Date(Date.now() + how.pageLastsMs) });
      if (how.losesAnswer) throw new Error("socket hang up");
      return { pageId, address: `https://cards.example.invalid/${pageId}`, endsAt: pages.get(pageId)!.endsAt };
    },
    lookAtPage: async (keys, pageId) => pageOf(keys, pageId).news,
    endPage: async (keys, pageId) => {
      const page = pageOf(keys, pageId);
      if (page.news.state === "open") page.news = { state: "ended" };
      return page.news;
    },
    readMessage: async (keys, { body, headers }) => {
      if (!isSignedBy(body, String(headers["x-stand-in-signature"] ?? ""), keys.messages ?? "")) return null;
      return JSON.parse(body.toString("utf8"));
    }
  };

  const message = (words: object, messageKey: string, seconds = Math.floor(Date.now() / 1000)) => {
    // With spaces in it, so that it only fits its signature as long as nobody reads and writes it again.
    const body = JSON.stringify(words, null, 2);
    return { body, headers: { "content-type": "application/json", "x-stand-in-signature": `t=${seconds},v1=${signMessage(body, messageKey, seconds)}` } };
  };
  const pageAt = (address: string) => {
    const page = pages.get(address.split("/").at(-1)!);
    if (!page) throw new Error("No such page");
    return page;
  };

  return {
    company,
    how,
    pages,
    /** The shopper types in a card. Gives back what the company knows now; nobody has told the shop yet. */
    pay: (address: string, changes: { amount?: number; currency?: string; paymentId?: string } = {}) => {
      const page = pageAt(address);
      if (page.news.state !== "open") throw new Error(`Nobody can pay on a page that is ${page.news.state}`);
      page.news = { state: "paid", paymentId: `pay_${randomBytes(8).toString("hex")}`, amount: page.amount, currency: page.currency, ...changes };
      return page;
    },
    /** What the company writes to the shop about a page. */
    tell: (address: string, messageKey: string, changes: object = {}, seconds?: number) => {
      const { reference, pageId, news, account } = pageAt(address);
      return message({ reference, pageId, isTest: account.startsWith("key_test_"), news, ...changes }, messageKey, seconds);
    },
    message
  };
};
