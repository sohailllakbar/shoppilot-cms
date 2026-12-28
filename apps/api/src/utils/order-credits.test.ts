import { Types } from "mongoose";
import { describe, expect, it } from "vitest";
import { OrderModel } from "../models/order.model.js";
import { cardsInUse, cardsOfCancelled, creditMoney, type CreditLine } from "./order-credits.js";

const [first, second] = [new Types.ObjectId(), new Types.ObjectId()];
const line = (card: Types.ObjectId, amount: number, why: CreditLine["why"], isPresent = false): CreditLine => ({ card, end: "4HTR", amount, why, isPresent });
const amounts = (lines: CreditLine[]) => lines.map(({ card, amount }) => [card === first ? "first" : "second", amount]);

describe("gift cards of an order", () => {
  it("are nothing on an older order", () => {
    expect(creditMoney({})).toEqual({ paid: 0, returned: 0, presents: 0 });
    expect(cardsInUse({ credits: null })).toEqual([]);
  });

  it("pay together, and the presents among them are known", () => {
    const credits = [line(first, 1000.1, "paid", true), line(second, 500.2, "paid")];
    expect(creditMoney({ credits })).toEqual({ paid: 1500.3, returned: 0, presents: 1000.1 });
    expect(amounts(cardsInUse({ credits }))).toEqual([["first", 1000.1], ["second", 500.2]]);
  });

  it("get their money back once when the order is cancelled, and can pay again", () => {
    const cancelled = [line(first, 1000, "paid", true), line(first, -1000, "cancelled", true)];
    expect(creditMoney({ credits: cancelled })).toEqual({ paid: 0, returned: 0, presents: 0 });
    expect(cardsInUse({ credits: cancelled })).toEqual([]);
    expect(amounts(cardsOfCancelled({ credits: cancelled }))).toEqual([["first", 1000]]);

    // Only 600 were left on it when the order went on.
    const again = [...cancelled, line(first, 600, "cancelled", true)];
    expect(creditMoney({ credits: again })).toEqual({ paid: 600, returned: 0, presents: 600 });
    expect(amounts(cardsInUse({ credits: again }))).toEqual([["first", 600]]);
    expect(amounts(cardsOfCancelled({ credits: again }))).toEqual([["first", 400]]);
  });

  it("read an order from the database like a plain one", () => {
    const order = new OrderModel({ credits: [line(first, 1000, "paid", true), line(first, -1000, "cancelled", true)].map((each) => ({ ...each, at: new Date() })) });
    expect(cardsOfCancelled(order).map(({ card, end, amount, isPresent }) => [String(card), end, amount, isPresent])).toEqual([[String(first), "4HTR", 1000, true]]);
  });

  it("know what a return gave back, on the old card and on a new one", () => {
    // 1,000 were paid with a present and 2,000 in money. 2,500 come back as credit.
    const credits = [line(first, 1000, "paid", true), line(first, -1000, "returned", true), line(second, -1500, "returned")];
    expect(creditMoney({ credits })).toEqual({ paid: 1000, returned: 2500, presents: 0 });
    expect(cardsInUse({ credits })).toEqual([]);
    expect(cardsOfCancelled({ credits })).toEqual([]);
  });
});
