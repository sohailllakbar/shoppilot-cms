import type { IncomingHttpHeaders } from "node:http";
import { isValidObjectId, type Types } from "mongoose";
import { requireStoreId, tenantContextStorage } from "../context/tenant-context.js";
import { OrderModel, type Order } from "../models/order.model.js";
import { PayPageModel, type PayPage } from "../models/payPage.model.js";
import { SettingsModel } from "../models/settings.model.js";
import { StoreModel } from "../models/store.model.js";
import { ApiError } from "../utils/api-error.js";
import { priceText } from "../utils/habits.js";
import { logger } from "../utils/logger.js";
import { roundMoney } from "../utils/money.js";
import { shopUrlOf } from "../utils/shop-url.js";
import { takeTurns } from "../utils/take-turns.js";
import type { TrackOrderInput } from "../validations/order.validation.js";
import { createSystemNotification } from "./notification.service.js";
import { sendNewOrderAlert, sendOrderConfirmation } from "./orderEmail.service.js";
import { findOrder } from "./orderTracking.service.js";
import { accountAt, accountInUse, type OpenAccount } from "./paymentAccount.service.js";
import { companyOf, CompanySaysNo, type PageNews } from "./paymentCompanies.js";
import { createPaymentOfOrder, syncPaymentOfPage } from "./payment.service.js";
import { tellNewOrder } from "./shopNews.service.js";

/**
 * Paying by card, the same for every company. An order is paid once and never twice:
 *
 * - Only one page per order is open at a time, and before another one opens, the company says how the old one stands.
 * - Only the company's word counts, signed in a message or asked for by us. A shopper who comes back proves nothing.
 * - One page is one payment in the books. The database itself refuses a second one, so the same message may come
 *   twice, late, or at the same moment as another.
 * - Before the shop writes down money from elsewhere, calls the order off or deletes it, the page is ended.
 */

const why = (error: unknown) => (error instanceof Error ? error.message : String(error));
type OrderId = Types.ObjectId | string;
const numberOf = (orderId: OrderId) => `ORD-${String(orderId).slice(-6).toUpperCase()}`;
/** One after the other for each order. Between several servers the database decides. */
const inLine = <T>(orderId: OrderId, work: () => Promise<T>) => takeTurns([`card ${String(orderId)}`], work);

const noAnswer = "The card company does not answer right now. Please try again in a few minutes.";

const openAmount = (order: Pick<Order, "totalAmount" | "paidSoFar">) => roundMoney(order.totalAmount - (order.paidSoFar ?? 0));
const waitsForMoney = (order: Pick<Order, "status" | "paymentStatus" | "totalAmount" | "paidSoFar">) =>
  order.status !== "cancelled" && ["unpaid", "failed"].includes(order.paymentStatus) && openAmount(order) > 0;

// --- The money is there ---

const tellShop = async (order: { _id: unknown; customerName: string }, title: string, message: string) => {
  await createSystemNotification({
    title, message, category: "payment", type: "warning", priority: "high",
    actionUrl: `/orders/${String(order._id)}`, actionLabel: "Look at the order", entityType: "order", entityId: String(order._id)
  }).catch((error: unknown) => logger.error("Failed to tell a shop about a card payment", { error: why(error), orderId: String(order._id) }));
};

/** Money that came although nobody was waiting for it: real, but the shop has to give it back. */
const tellAboutExtra = async (orderId: Types.ObjectId, amount: number) => {
  const [order, settings] = await Promise.all([OrderModel.findById(orderId).select("customerName status totalAmount paidSoFar").lean(), SettingsModel.findOne({}).select("currencySymbol").lean()]);
  if (!order) return;
  const price = (money: number) => priceText(settings?.currencySymbol || "Rs", money);
  const extra = roundMoney((order.paidSoFar ?? 0) - order.totalAmount);
  if (order.status === "cancelled") await tellShop(order, "Money for an order that was called off", `${order.customerName} paid ${price(amount)} by card for ${numberOf(orderId)}, but it was called off. Please send the order after all, or give the money back.`);
  else if (extra > 0) await tellShop(order, "An order was paid more than once", `${order.customerName} paid ${price(extra)} too much for ${numberOf(orderId)}. Please give that back.`);
};

/** The order does not wait any more: now the shopper and the shop hear about it, and only once. */
export const letGo = async (orderId: OrderId) => {
  const order = await OrderModel.findOneAndUpdate({ _id: orderId, waitsForCard: true, paymentStatus: "paid", status: { $ne: "cancelled" } }, { $unset: { waitsForCard: 1 } }, { returnDocument: "after" });
  if (!order) return;
  const failed = (what: string) => (error: unknown) => logger.error(`Failed to send ${what}`, { error: why(error), orderId: order.id });
  void sendOrderConfirmation(order.toObject()).catch(failed("the confirmation of an order that was paid by card"));
  void sendNewOrderAlert(order.toObject()).catch(failed("the news about an order that was paid by card"));
  await tellNewOrder(order).catch(failed("the notice about an order that was paid by card"));
};

const writePayment = async (page: PayPage, news: Extract<PageNews, { state: "paid" }>) => {
  const order = await OrderModel.findById(page.orderId);
  const company = companyOf(page.company);
  if (!order || !company) throw new Error(`Money came for ${numberOf(page.orderId)}, but the order is gone`);
  await createPaymentOfOrder(
    order,
    {
      amount: news.amount, paymentMethod: "card", paymentProvider: company.provider, paymentStatus: "paid", paymentReference: news.paymentId, gatewayTransactionId: news.paymentId,
      payPage: page._id, internalNotes: `Paid on the page of ${company.name}`, metadata: { source: "card" }
    },
    null
  );
};

const takenField = (error: unknown) => {
  const { code, keyPattern } = (error ?? {}) as { code?: number; keyPattern?: object };
  return code === 11000 && keyPattern ? Object.keys(keyPattern) : [];
};

/** What the company says about a page. Safe to hear again, in any order. */
const takeNews = async (page: PayPage, news: PageNews) => {
  if (news.state === "open") return;
  if (news.state === "ended") {
    // "Nobody paid" may arrive after "paid", and never takes that back.
    await PayPageModel.updateOne({ _id: page._id, state: "open" }, { state: "ended" });
    return;
  }

  if (news.currency.toUpperCase() !== page.currency.toUpperCase() || !(news.amount > 0)) {
    logger.error("A card payment in another currency is not counted", { page: String(page._id), paymentId: news.paymentId, currency: news.currency, expected: page.currency });
    const { modifiedCount } = await PayPageModel.updateOne({ _id: page._id, state: "open" }, { state: "ended" });
    const order = modifiedCount ? await OrderModel.findById(page.orderId).select("customerName").lean() : null;
    if (order) await tellShop(order, "Please look at a card payment", `A payment for ${numberOf(page.orderId)} came in another currency, so we did not count it. Please look at it on the page of the card company.`);
    return;
  }

  // Once it is in the books it stays as the shop keeps it: given back, or deleted on purpose.
  const isKnown = await PayPageModel.exists({ _id: page._id, state: "paid" });
  if (!isKnown) {
    try {
      await writePayment(page, news);
    } catch (error) {
      if (!takenField(error).some((field) => field === "payPage" || field === "gatewayTransactionId")) throw error;
      // The same news a moment ago, maybe from another server that stopped halfway.
      if (!(await syncPaymentOfPage(page._id))) {
        logger.error("The same card payment came for two orders and counts only once", { page: String(page._id), paymentId: news.paymentId });
        await PayPageModel.updateOne({ _id: page._id, state: "open" }, { state: "ended" });
        return;
      }
    }
    const { modifiedCount } = await PayPageModel.updateOne({ _id: page._id, state: { $ne: "paid" } }, { state: "paid" });
    if (modifiedCount) await tellAboutExtra(page.orderId, news.amount);
  }
  await letGo(page.orderId);
};

// --- The page ---

const accountOfPage = async (page: PayPage): Promise<OpenAccount> => {
  const account = await accountAt(page.company);
  if (!account) throw new ApiError(503, noAnswer);
  return account;
};

/** Asks the company for the page. If its first answer got lost, the same question gives the same page. */
const reachPage = async (page: PayPage, { company, keys }: OpenAccount): Promise<PayPage> => {
  if (page.pageId) return page;
  const order = await OrderModel.findById(page.orderId).select("customerEmail").lean();
  try {
    const opened = await company.openPage(keys, { reference: String(page._id), amount: page.amount, currency: page.currency, orderNumber: numberOf(page.orderId), email: order?.customerEmail ?? "", backTo: page.backTo });
    await PayPageModel.updateOne({ _id: page._id }, opened);
    return { ...page, ...opened };
  } catch (error) {
    if (!(error instanceof CompanySaysNo)) throw error;
    // There is no such page, so the next try starts a new one.
    await PayPageModel.updateOne({ _id: page._id, state: "open" }, { state: "ended" });
    logger.error("A card company does not want to open a page", { company: company.id, page: String(page._id), error: error.message });
    throw new ApiError(502, "The card company did not accept this payment. Please choose another way to pay, or write to the shop.");
  }
};

const openPageOf = (orderId: OrderId) => PayPageModel.findOne({ orderId, state: "open" }).lean<PayPage | null>();

/** Any failure that is not already in plain words means that the company could not be asked. */
const askCompany = async <T>(page: PayPage, ask: () => Promise<T>) => {
  try {
    return await ask();
  } catch (error) {
    if (error instanceof ApiError) throw error;
    logger.warn("A card company could not be asked", { company: page.company, page: String(page._id), error: why(error) });
    throw new ApiError(503, noAnswer);
  }
};

const askPage = (page: PayPage, how: "lookAtPage" | "endPage") =>
  askCompany(page, async () => {
    const account = await accountOfPage(page);
    const reached = await reachPage(page, account);
    const news = await account.company[how](account.keys, reached.pageId);
    return { news, page: reached };
  });

const endOpenPage = async (page: PayPage) => {
  const { news } = await askPage(page, "endPage");
  if (news.state === "open") throw new ApiError(503, noAnswer);
  await takeNews(page, news);
  return news.state;
};

/** Less than this is too short to type in a card. */
const shortestMs = 2 * 60 * 1000;
const isStillGood = (page: PayPage) => Boolean(page.address) && (!page.endsAt || page.endsAt.getTime() - Date.now() > shortestMs);

/** Where the shopper pays this order now. The same page again, as long as it is right. */
export const openPayPage = (orderId: OrderId) =>
  inLine(orderId, async () => {
    let page = await openPageOf(orderId);
    if (page) {
      // Maybe they have paid there, and the message is only late. Another page now would take the money twice.
      const asked = await askPage(page, "lookAtPage");
      await takeNews(page, asked.news);
      page = asked.news.state === "open" ? asked.page : null;
    }

    const [order, account, settings, store] = await Promise.all([
      OrderModel.findById(orderId).lean(),
      accountInUse(),
      SettingsModel.findOne({}).select("currency").lean(),
      StoreModel.findById(requireStoreId()).select("slug ownAddress").lean()
    ]);
    if (!order || !store) throw new ApiError(404, "Order not found");
    if (!waitsForMoney(order)) throw new ApiError(409, order.paymentStatus === "paid" ? "This order is already paid. Thank you!" : "This order does not wait for money. Please open the page again.");
    if (!account || account.isTest) throw new ApiError(409, "This shop does not take cards right now. Please write to the shop.");

    const wanted = { company: account.company.id, amount: openAmount(order), currency: settings?.currency ?? "PKR" };
    if (page) {
      if (isStillGood(page) && page.company === wanted.company && page.amount === wanted.amount && page.currency === wanted.currency) return { address: page.address, endsAt: page.endsAt };
      if ((await endOpenPage(page)) === "paid") throw new ApiError(409, "This order is already paid. Thank you!");
    }

    const backTo = `${shopUrlOf(store)}/track-order?order=${numberOf(orderId)}`;
    const created = await new PayPageModel({ ...wanted, orderId, backTo, isTest: account.isTest }).save().catch((error: unknown) => {
      if (takenField(error).includes("orderId")) throw new ApiError(409, "This page is being opened already. Please try again in a moment.");
      throw error;
    });
    const fresh = created.toObject() as PayPage;
    const opened = await askCompany(fresh, () => reachPage(fresh, account));
    return { address: opened.address, endsAt: opened.endsAt };
  });

/** Right after the order. If the company does not answer, the order is there all the same, and can be paid a little later. */
export const firstPayPage = async (orderId: OrderId) => {
  try {
    return (await openPayPage(orderId)).address;
  } catch (error) {
    logger.warn("No pay page for a new order yet", { orderId: String(orderId), error: why(error) });
    return "";
  }
};

/** For the page of an order, by its number and the phone. */
export const payOrder = async (input: TrackOrderInput) => {
  const order = await findOrder(input);
  if (order.paymentMethod !== "card") throw new ApiError(409, "This order is not paid by card");
  return openPayPage(order._id);
};

/** The shopper is back from the company's page. We ask the company, and not their browser. */
export const lookAtPayment = async (input: TrackOrderInput) => {
  const { _id } = await findOrder(input);
  await inLine(_id, async () => {
    const page = await openPageOf(_id);
    if (page) await takeNews(page, (await askPage(page, "lookAtPage")).news);
  });
  const order = await OrderModel.findById(_id).select("status paymentStatus totalAmount paidSoFar").lean();
  return { isPaid: order?.paymentStatus === "paid", toPay: order && waitsForMoney(order) ? openAmount(order) : 0 };
};

/** Before the shop does something after which nobody should pay any more. */
export const stopPaying = (orderId: OrderId) =>
  inLine(orderId, async () => {
    const page = await openPageOf(orderId);
    if (page && (await endOpenPage(page)) === "paid") throw new ApiError(409, "The customer has just paid by card. Please look at the order again.");
  });

const surelyOverMs = 60 * 60 * 1000;

/** Before the keys go: everybody who is on a page of this company now. */
export const endAllPages = async (company: string) => {
  const pages = await PayPageModel.find({ company, state: "open" }).lean<PayPage[]>();
  for (const page of pages) {
    await inLine(page.orderId, async () => {
      try {
        await endOpenPage(page);
      } catch (error) {
        // Keys that do not work any more must not stop the owner from typing new ones, once nobody can be on a page.
        const lastMoment = page.endsAt ?? page.createdAt;
        if (Date.now() - lastMoment.getTime() < surelyOverMs) throw new ApiError(409, "Somebody is paying by card right now. Please try again in an hour.");
        logger.warn("An old pay page is taken as ended", { page: String(page._id), error: why(error) });
        await PayPageModel.updateOne({ _id: page._id, state: "open" }, { state: "ended" });
      }
    });
  }
};

// --- The message ---

/**
 * What a company sends to us. Anybody can write to this address, so nothing in it counts before the signature is
 * right. A wrong one changes nothing. When we fail ourselves, the error makes the company send it again later.
 */
export const takeMessage = async (companyId: string, storeId: string, body: Buffer, headers: IncomingHttpHeaders) => {
  if (!companyOf(companyId) || !/^[a-f\d]{24}$/i.test(storeId)) throw new ApiError(404, "Nobody reads messages here");

  // No sign-in and no name of a shop: the address says which one, and the keys of that shop prove it.
  await tenantContextStorage.run({ storeId, role: null, userId: null, isPlatformAdmin: false }, async () => {
    const account = await accountAt(companyId);
    if (!account) throw new ApiError(404, "Nobody reads messages here");
    const message = await account.company.readMessage(account.keys, { body, headers });
    if (!message) {
      logger.warn("A message about a card payment was not signed by the company", { company: companyId, storeId });
      throw new ApiError(400, "This message is not signed by the company");
    }
    const { news, reference, pageId, isTest } = message;
    if (!news) return;

    // The same account may also be used for another website, so a page that is not ours is nothing strange.
    const page = isValidObjectId(reference) ? await PayPageModel.findOne({ _id: reference, company: companyId }).lean<PayPage | null>() : null;
    if (!page || (page.pageId && page.pageId !== pageId) || page.isTest !== isTest) {
      logger.info("A message about a card payment is not about one of our pages", { company: companyId, storeId });
      return;
    }
    await inLine(page.orderId, () => takeNews(page, news));
  });
};
