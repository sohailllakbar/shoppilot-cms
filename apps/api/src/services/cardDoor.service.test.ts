import { beforeEach, describe, expect, it, vi } from "vitest";
import { tenantContextStorage } from "../context/tenant-context.js";

const storeId = "665f1a2b3c4d5e6f7a8b9c0d";
const otherStore = "665f1a2b3c4d5e6f7a8b9c0e";
const orderId = "665f1a2b3c4d5e6f7a8b9d01";

type Row = Record<string, unknown>;
const db = vi.hoisted(() => ({ pages: [] as Record<string, unknown>[], accounts: [] as Record<string, unknown>[], orders: [] as Record<string, unknown>[], payments: [] as Record<string, unknown>[], count: 0 }));
const told = vi.hoisted(() => ({ notices: [] as string[], confirmations: 0, alerts: 0, news: 0, log: [] as unknown[] }));

/** The few questions that the card door asks the database, and its two rules about what may stand there only once. */
const table = vi.hoisted(() => (rows: Record<string, unknown>[], assertUnique: (row: Record<string, unknown>) => void = () => undefined) => {
  type Row = Record<string, unknown>;
  const fits = (row: Row, wanted: Row) => Object.entries(wanted).every(([key, value]) => (value && typeof value === "object" && "$ne" in value ? String(row[key]) !== String(value.$ne) : String(row[key]) === String(value)));
  type Query = { select: () => Query; lean: () => Promise<unknown>; then: (done: (value: unknown) => unknown, failed: (error: unknown) => unknown) => Promise<unknown> };
  const answer = (value: unknown): Query => {
    const copy = () => structuredClone(value);
    const query: Query = { select: () => query, lean: async () => copy(), then: (done, failed) => Promise.resolve(copy()).then(done, failed) };
    return query;
  };
  const change = (row: Row, { $set, $unset, $setOnInsert: _new, ...plain }: Row) => {
    Object.assign(row, plain, $set);
    for (const key of Object.keys(($unset as Row) ?? {})) delete row[key];
  };
  return class {
    row: Row;
    constructor(row: Row) {
      db.count += 1;
      this.row = { _id: db.count.toString(16).padStart(24, "0"), state: "open", pageId: "", address: "", createdAt: new Date(), ...row };
    }
    async save() {
      assertUnique(this.row);
      rows.push(this.row);
      return { toObject: () => structuredClone(this.row) };
    }
    static find(wanted: Row): Query {
      return answer(rows.filter((row) => fits(row, wanted)));
    }
    static findOne(wanted: Row): Query {
      return answer(rows.find((row) => fits(row, wanted)) ?? null);
    }
    static findById(id: unknown): Query {
      return answer(rows.find((row) => fits(row, { _id: id })) ?? null);
    }
    static async exists(wanted: Row): Promise<object | null> {
      return rows.some((row) => fits(row, wanted)) ? {} : null;
    }
    static async updateOne(wanted: Row, changes: Row, options?: { upsert?: boolean }): Promise<{ modifiedCount: number }> {
      const row = rows.find((each) => fits(each, wanted));
      if (row) change(row, changes);
      else if (options?.upsert) rows.push({ ...wanted, ...(changes.$setOnInsert as Row), ...(changes.$set as Row) });
      return { modifiedCount: row ? 1 : 0 };
    }
    static async updateMany(wanted: Row, changes: Row): Promise<void> {
      rows.filter((row) => fits(row, wanted)).forEach((row) => change(row, changes));
    }
    static async deleteOne(wanted: Row): Promise<void> {
      rows.splice(rows.findIndex((row) => fits(row, wanted)), 1);
    }
  };
});
const duplicate = vi.hoisted(() => (...fields: string[]) => Object.assign(new Error("E11000"), { code: 11000, keyPattern: Object.fromEntries(["storeId", ...fields].map((field) => [field, 1])) }));

vi.mock("../models/payPage.model.js", () => ({
  PayPageModel: table(db.pages, (row) => {
    if (db.pages.some((page) => page.orderId === row.orderId && page.state === "open")) throw duplicate("orderId");
  })
}));
vi.mock("../models/paymentAccount.model.js", () => ({ PaymentAccountModel: table(db.accounts) }));
vi.mock("../models/settings.model.js", () => ({ SettingsModel: table([{ currency: "USD", currencySymbol: "$" }]) }));
vi.mock("../models/store.model.js", () => ({ StoreModel: table([{ _id: "665f1a2b3c4d5e6f7a8b9c0d", slug: "noor" }]) }));
vi.mock("../models/order.model.js", () => ({
  OrderModel: {
    findById: (id: unknown) => table(db.orders).findById(id),
    findOneAndUpdate: async (wanted: Row, changes: Row) => {
      const orders = table(db.orders);
      if (!(await orders.exists(wanted))) return null;
      await orders.updateOne(wanted, changes);
      const order = await orders.findById(wanted._id);
      return { ...(order as Row), id: wanted._id, toObject: () => order };
    }
  }
}));
// The books: what payment.service.ts does with a payment, with the two rules of its record.
const addUp = vi.hoisted(() => () => {
  const order = db.orders[0]!;
  order.paidSoFar = db.payments.reduce((sum, payment) => sum + Number(payment.amount), Number(order.byHand ?? 0));
  if (Number(order.paidSoFar) >= Number(order.totalAmount)) order.paymentStatus = "paid";
});
vi.mock("./payment.service.js", () => ({
  createPaymentOfOrder: async (_order: unknown, own: Record<string, unknown>) => {
    await new Promise((resolve) => setTimeout(resolve, 1));
    // A real database names only one of the rules that are broken, and nobody knows which.
    if (db.payments.some((payment) => payment.gatewayTransactionId === own.gatewayTransactionId)) throw duplicate("paymentProvider", "gatewayTransactionId");
    if (db.payments.some((payment) => payment.payPage === own.payPage)) throw duplicate("payPage");
    db.payments.push(own);
    addUp();
  },
  syncPaymentOfPage: async (page: unknown) => {
    addUp();
    return db.payments.some((payment) => payment.payPage === page);
  }
}));
vi.mock("./orderTracking.service.js", () => ({ findOrder: async () => db.orders[0] }));
vi.mock("./orderEmail.service.js", () => ({ sendOrderConfirmation: async () => void (told.confirmations += 1), sendNewOrderAlert: async () => void (told.alerts += 1) }));
vi.mock("./shopNews.service.js", () => ({ tellNewOrder: async () => void (told.news += 1) }));
vi.mock("./notification.service.js", () => ({ createSystemNotification: async ({ title }: { title: string }) => void told.notices.push(title) }));
vi.mock("./audit-log.service.js", () => ({ recordAuditLog: async (entry: unknown) => void told.log.push(entry) }));
vi.mock("../utils/logger.js", () => ({ logger: { info: () => undefined, warn: (...words: unknown[]) => void told.log.push(words), error: (...words: unknown[]) => void told.log.push(words) } }));

const { endAllPages, firstPayPage, lookAtPayment, openPayPage, stopPaying, takeMessage } = await import("./cardDoor.service.js");
const { accountAt, listPaymentCompanies, removeKeys, saveKeys, switchCompany, takesCards } = await import("./paymentAccount.service.js");
const { addCompany } = await import("./paymentCompanies.js");
const { standInCompany } = await import("../scripts/standInCompany.js");

const inShop = <T>(work: () => Promise<T>, id = storeId) => tenantContextStorage.run({ storeId: id, role: null, userId: null, isPlatformAdmin: false }, work);
const actor = { userId: "665f1a2b3c4d5e6f7a8b9c05", email: "owner@example.invalid", storeId };
const keys = { secret: "key_live_abcdefgh1234", messages: "msg_abcdefgh5678" };
const phone = { orderNumber: "ORD-8B9D01", phone: "0300 1234567" };
const pay = { code: (status: number) => expect.objectContaining({ statusCode: status }) };

let standIn: ReturnType<typeof standInCompany>;
const order = () => db.orders[0] as Row & { paymentStatus: string; paidSoFar: number; status: string };
const openPage = async () => (await inShop(() => openPayPage(orderId))).address;
const arrives = ({ body, headers }: { body: string; headers: Record<string, string> }, shop = storeId) => takeMessage("stand-in", shop, Buffer.from(body), headers);

beforeEach(async () => {
  for (const rows of [db.pages, db.accounts, db.orders, db.payments]) rows.length = 0;
  Object.assign(told, { notices: [], confirmations: 0, alerts: 0, news: 0, log: [] });
  db.orders.push({ _id: orderId, customerName: "Hina", customerEmail: "", paymentMethod: "card", totalAmount: 250, paidSoFar: 0, paymentStatus: "unpaid", status: "pending", waitsForCard: true });
  standIn = standInCompany();
  addCompany(standIn.company);
  await inShop(() => saveKeys("stand-in", keys, actor, endAllPages));
  await inShop(() => switchCompany("stand-in", true, actor));
  told.log.length = 0;
});

describe("an order that is paid by card", () => {
  it("is paid when the company says so, and only then do the shopper and the shop hear about it", async () => {
    const address = await openPage();
    standIn.pay(address);
    expect([order().paymentStatus, told.confirmations, told.news]).toEqual(["unpaid", 0, 0]);

    await arrives(standIn.tell(address, keys.messages));
    expect([order().paymentStatus, order().paidSoFar, db.payments.length]).toEqual(["paid", 250, 1]);
    expect([told.confirmations, told.alerts, told.news, told.notices]).toEqual([1, 1, 1, []]);
  });

  it("is paid once when the message comes twice, ten times at the same moment, and again after that", async () => {
    const address = await openPage();
    standIn.pay(address);
    await Promise.all(Array.from({ length: 10 }, () => arrives(standIn.tell(address, keys.messages))));
    await arrives(standIn.tell(address, keys.messages));
    expect([db.payments.length, order().paidSoFar, told.confirmations, told.news, told.notices]).toEqual([1, 250, 1, 1, []]);
  });

  it("finishes what another server left halfway, when the company tells us again", async () => {
    const address = await openPage();
    const { news } = standIn.pay(address);
    // The payment stands in the books, and then the power went out.
    db.payments.push({ amount: 250, payPage: db.pages[0]!._id, gatewayTransactionId: (news as { paymentId: string }).paymentId });
    await arrives(standIn.tell(address, keys.messages));
    expect([db.payments.length, order().paymentStatus, db.pages[0]!.state, told.confirmations]).toEqual([1, "paid", "paid", 1]);
  });

  it("stays paid when an old “nobody paid” comes after it", async () => {
    const address = await openPage();
    standIn.pay(address);
    await arrives(standIn.tell(address, keys.messages));
    await arrives(standIn.tell(address, keys.messages, { news: { state: "ended" } }));
    await arrives(standIn.tell(address, keys.messages, { news: { state: "open" } }));
    expect([order().paymentStatus, db.pages[0]!.state]).toEqual(["paid", "paid"]);
  });

  it("counts a payment that comes long after the page has ended", async () => {
    const address = await openPage();
    standIn.pay(address);
    await arrives(standIn.tell(address, keys.messages, { news: { state: "ended" } }));
    expect(order().paymentStatus).toBe("unpaid");
    await arrives(standIn.tell(address, keys.messages));
    expect([order().paymentStatus, db.payments.length]).toEqual(["paid", 1]);
  });

  it("is not written again after the shop took the payment out of the books", async () => {
    const address = await openPage();
    standIn.pay(address);
    await arrives(standIn.tell(address, keys.messages));
    db.payments.length = 0;
    await arrives(standIn.tell(address, keys.messages));
    expect(db.payments).toEqual([]);
  });
});

describe("a stranger", () => {
  const nothingHappened = () => expect([order().paymentStatus, db.payments.length, db.pages[0]!.state, told.confirmations]).toEqual(["unpaid", 0, "open", 0]);

  it("cannot say that an order is paid", async () => {
    const address = await openPage();
    const paid = { news: { state: "paid", paymentId: "pay_false", amount: 250, currency: "USD" } };
    await expect(arrives(standIn.tell(address, "msg_of_a_stranger", paid))).rejects.toEqual(pay.code(400));
    const real = standIn.tell(address, keys.messages);
    await expect(arrives({ ...real, body: real.body.replace('"open"', '"paid"') })).rejects.toEqual(pay.code(400));
    await expect(arrives({ ...real, headers: {} })).rejects.toEqual(pay.code(400));
    await expect(arrives(standIn.tell(address, keys.messages, paid, Math.floor(Date.now() / 1000) - 3600))).rejects.toEqual(pay.code(400));
    nothingHappened();
  });

  it("with a shop of their own cannot pay the orders of another one", async () => {
    const address = await openPage();
    const paid = { news: { state: "paid", paymentId: "pay_false", amount: 250, currency: "USD" } };
    db.accounts.length = 0;
    const theirs = { secret: "key_live_zzzzzzzz9999", messages: "msg_zzzzzzzz9999" };
    await inShop(() => saveKeys("stand-in", theirs, { ...actor, storeId: otherStore }, endAllPages), otherStore);
    // Their message is for their own shop. At the address of the other one their keys open nothing at all.
    await expect(arrives(standIn.tell(address, theirs.messages, paid), storeId)).rejects.toEqual(pay.code(503));
    nothingHappened();
  });

  it("gets no further with a page, a company or a shop that does not exist", async () => {
    const address = await openPage();
    const paid = { news: { state: "paid", paymentId: "pay_1", amount: 250, currency: "USD" } };
    for (const odd of [{ reference: "665f1a2b3c4d5e6f7a8b9fff" }, { reference: { $ne: null } }, { reference: "" }, { pageId: "page_other" }, { isTest: true }]) await arrives(standIn.tell(address, keys.messages, { ...paid, ...odd }));
    await expect(takeMessage("nobody", storeId, Buffer.from("{}"), {})).rejects.toEqual(pay.code(404));
    await expect(takeMessage("stand-in", "x", Buffer.from("{}"), {})).rejects.toEqual(pay.code(404));
    nothingHappened();
  });

  it("who comes back from the page without paying has not paid", async () => {
    await openPage();
    expect(await inShop(() => lookAtPayment(phone))).toEqual({ isPaid: false, toPay: 250 });
    nothingHappened();
  });
});

describe("one page at a time", () => {
  it("gives the same page again, also to two taps at once", async () => {
    const [first, second] = await Promise.all([openPage(), openPage()]);
    expect(second).toBe(first);
    expect([await openPage(), standIn.pages.size]).toEqual([first, 1]);
  });

  it("asks the company first, so somebody whose message is late cannot pay twice", async () => {
    const address = await openPage();
    standIn.pay(address);
    await expect(openPage()).rejects.toEqual(pay.code(409));
    expect([standIn.pages.size, order().paymentStatus, db.payments.length]).toEqual([1, "paid", 1]);
    await arrives(standIn.tell(address, keys.messages));
    expect([db.payments.length, told.confirmations]).toEqual([1, 1]);
  });

  it("finds the page again whose address got lost on the way", async () => {
    standIn.how.losesAnswer = true;
    expect(await inShop(() => firstPayPage(orderId))).toBe("");
    await expect(openPage()).rejects.toEqual(pay.code(503));
    standIn.how.losesAnswer = false;
    await openPage();
    expect([standIn.pages.size, db.pages.length]).toEqual([1, 1]);
  });

  it("gives no other page while the company does not answer", async () => {
    await openPage();
    standIn.how.isDown = true;
    await expect(openPage()).rejects.toEqual(pay.code(503));
    expect(db.pages.length).toBe(1);
  });

  it("starts again after the company said no", async () => {
    standIn.how.saysNo = true;
    await expect(openPage()).rejects.toEqual(pay.code(502));
    standIn.how.saysNo = false;
    expect(await openPage()).toContain("https://");
    expect(db.pages.map(({ state }) => state)).toEqual(["ended", "open"]);
  });

  it("ends the old page when the sum has changed, or its time is nearly over", async () => {
    const first = await openPage();
    order().totalAmount = 300;
    const second = await openPage();
    expect(() => standIn.pay(first)).toThrow("ended");
    db.pages.find(({ state }) => state === "open")!.endsAt = new Date(Date.now() + 60_000);
    expect(await openPage()).not.toBe(second);
    expect(() => standIn.pay(second)).toThrow("ended");
    expect(standIn.pages.size).toBe(3);
  });

  it("opens none for an order that is paid, called off, or in a shop without cards", async () => {
    order().status = "cancelled";
    await expect(openPage()).rejects.toEqual(pay.code(409));
    Object.assign(order(), { status: "pending", paymentStatus: "paid" });
    await expect(openPage()).rejects.toEqual(pay.code(409));
    order().paymentStatus = "unpaid";
    await inShop(() => switchCompany("stand-in", false, actor));
    await expect(openPage()).rejects.toEqual(pay.code(409));
    expect(standIn.pages.size).toBe(0);
  });

  it("asks only for what a gift card or a part in advance leaves open", async () => {
    order().paidSoFar = 100;
    await openPage();
    expect([...standIn.pages.values()].map(({ amount }) => amount)).toEqual([150]);
  });
});

describe("money from somewhere else", () => {
  it("is written down only after nobody can pay on the page any more", async () => {
    const address = await openPage();
    await inShop(() => stopPaying(orderId));
    expect(() => standIn.pay(address)).toThrow("ended");
    await inShop(() => stopPaying(orderId));
  });

  it("is not written down when the customer has just paid by card, or nobody knows", async () => {
    const address = await openPage();
    standIn.how.isDown = true;
    await expect(inShop(() => stopPaying(orderId))).rejects.toEqual(pay.code(503));
    standIn.how.isDown = false;
    standIn.pay(address);
    await expect(inShop(() => stopPaying(orderId))).rejects.toEqual(pay.code(409));
    expect([order().paymentStatus, db.payments.length]).toEqual(["paid", 1]);
  });

  it("that came all the same is counted, and the shop hears that it has to give it back", async () => {
    const address = await openPage();
    Object.assign(order(), { byHand: 250, paidSoFar: 250, paymentStatus: "paid" });
    standIn.pay(address);
    await arrives(standIn.tell(address, keys.messages));
    await arrives(standIn.tell(address, keys.messages));
    expect([db.payments.length, told.notices]).toEqual([1, ["An order was paid more than once"]]);
  });

  it("for an order that was called off is told too, and nobody gets a confirmation", async () => {
    const address = await openPage();
    order().status = "cancelled";
    standIn.pay(address);
    await arrives(standIn.tell(address, keys.messages));
    expect([told.notices, told.confirmations]).toEqual([["Money for an order that was called off"], 0]);
  });

  it("of another kind is not counted, and the shop hears about it once", async () => {
    const address = await openPage();
    standIn.pay(address, { currency: "PKR" });
    await arrives(standIn.tell(address, keys.messages));
    await arrives(standIn.tell(address, keys.messages));
    expect([db.payments.length, order().paymentStatus, told.notices]).toEqual([0, "unpaid", ["Please look at a card payment"]]);
  });

  it("is a part when less came, and the order goes on waiting for the rest", async () => {
    const address = await openPage();
    standIn.pay(address, { amount: 200 });
    await arrives(standIn.tell(address, keys.messages));
    expect([order().paymentStatus, order().paidSoFar, told.confirmations]).toEqual(["unpaid", 200, 0]);
    standIn.pay(await openPage());
    expect(await inShop(() => lookAtPayment(phone))).toEqual({ isPaid: true, toPay: 0 });
    expect([db.payments.map(({ amount }) => amount), told.confirmations]).toEqual([[200, 50], 1]);
  });

  it("that the company counts for two orders pays only one", async () => {
    const address = await openPage();
    db.payments.push({ amount: 0, payPage: "another", gatewayTransactionId: "pay_same" });
    standIn.pay(address, { paymentId: "pay_same" });
    await arrives(standIn.tell(address, keys.messages));
    expect([db.payments.length, order().paymentStatus]).toEqual([1, "unpaid"]);
  });
});

describe("the keys of a shop", () => {
  it("are kept locked, and nobody sees more of them than the end", async () => {
    const seen = JSON.stringify([db.accounts, await inShop(listPaymentCompanies), told.log]);
    for (const key of Object.values(keys)) expect(seen).not.toContain(key);
    expect((await inShop(listPaymentCompanies))[0]).toMatchObject({ isConnected: true, isOn: true, isTest: false, keys: [{ name: "Secret key", ending: "1234" }, { name: "Message key", ending: "5678" }], messagesTo: `/api/card-payments/messages/stand-in/${storeId}` });
    expect((await inShop(() => accountAt("stand-in")))?.keys).toEqual(keys);
  });

  it("open nothing when their record is moved to another shop or another company", async () => {
    await expect(inShop(() => accountAt("stand-in"), otherStore)).rejects.toEqual(pay.code(503));
    addCompany(standInCompany("second").company);
    db.accounts[0]!.company = "second";
    await expect(inShop(() => accountAt("second"))).rejects.toEqual(pay.code(503));
  });

  it("are looked at before they are kept, and never repeated in an answer", async () => {
    const save = (typed: Record<string, string>) => inShop(() => saveKeys("stand-in", typed, actor, endAllPages)).then(() => "", (error: Error) => error.message);
    expect(await save({ secret: keys.messages })).toBe("This does not look like the “Secret key” of Stand-in Cards. Please copy it again.");
    expect(await save({ secret: "key_live_abcdunknown" })).toBe("Stand-in Cards does not know these keys. Please copy them again.");
    standIn.how.isDown = true;
    expect(await save({ secret: "key_live_abcdefgh9999" })).toBe("Stand-in Cards does not answer right now. Please try again in a few minutes.");
    standIn.how.isDown = false;
    expect((await inShop(() => accountAt("stand-in")))?.keys).toEqual(keys);
    // An empty field keeps the key from before, and the card stays on.
    expect(await save({ secret: "key_live_abcdefgh9999", messages: "" })).toBe("");
    expect((await inShop(() => accountAt("stand-in")))?.keys).toEqual({ ...keys, secret: "key_live_abcdefgh9999" });
    expect(await inShop(takesCards)).toBe(true);
  });

  it("for trying out never let anybody order", async () => {
    await inShop(() => saveKeys("stand-in", { secret: "key_test_abcdefgh1234" }, actor, endAllPages));
    expect(await inShop(takesCards)).toBe(false);
    await expect(inShop(() => switchCompany("stand-in", true, actor))).rejects.toEqual(pay.code(409));
    await expect(openPage()).rejects.toEqual(pay.code(409));
  });

  it("do not change or go while somebody may be paying with the old ones", async () => {
    const address = await openPage();
    standIn.how.isDown = true;
    await expect(inShop(() => removeKeys("stand-in", actor, endAllPages))).rejects.toEqual(pay.code(409));
    expect(db.accounts.length).toBe(1);
    standIn.how.isDown = false;
    await inShop(() => removeKeys("stand-in", actor, endAllPages));
    expect(() => standIn.pay(address)).toThrow("ended");
    expect([db.accounts.length, db.pages[0]!.state]).toEqual([0, "ended"]);
  });

  it("can be changed when the old ones are dead, once nobody can be on a page any more", async () => {
    await openPage();
    standIn.pages.clear();
    const change = () => inShop(() => saveKeys("stand-in", { secret: "key_live_newnewnew1" }, actor, endAllPages));
    await expect(change()).rejects.toEqual(pay.code(409));
    expect(await inShop(takesCards)).toBe(true);
    db.pages[0]!.endsAt = new Date(Date.now() - 2 * 60 * 60 * 1000);
    await change();
    expect(db.pages[0]!.state).toBe("ended");
  });

  it("leave a line about who did it", async () => {
    await inShop(() => switchCompany("stand-in", false, actor));
    expect(told.log).toEqual([{ action: "store.card_account_changed", actorId: actor.userId, actorEmail: actor.email, storeId, metadata: { company: "stand-in", what: "switched off" } }]);
  });
});
