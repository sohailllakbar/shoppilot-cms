import { paymentNames, paymentOptions, paymentWords, toSendNow, type PayToAccount } from "../../../../packages/shared/src/index";
import { describe, expect, it } from "vitest";
import { changesIn, findProblem, formFromSettings } from "../../../admin/app/settings/settingsData";
import type { StoreSettings } from "../../../admin/app/settings/types";
import { updateSettingsSchema } from "../validations/settings.validation.js";
import { availablePaymentMethods } from "./payment-methods.js";

const bank: PayToAccount = { kind: "bank", name: "My Bank", title: "Demo", number: "PK00 0001" };
const wallet: PayToAccount = { kind: "wallet", name: "Easypaisa", title: "Demo", number: "0300 0000001" };

describe("what the shopper should send now", () => {
  const order = { status: "pending", paymentStatus: "unpaid", paymentMethod: "bank_transfer", totalAmount: 2200 };

  it("is everything for a transfer, and nothing for cash", () => {
    expect(toSendNow(order)).toBe(2200);
    expect(toSendNow({ ...order, paidSoFar: 500 })).toBe(1700);
    expect(toSendNow({ ...order, paymentMethod: "cash_on_delivery" })).toBe(0);
    for (const over of [{ status: "cancelled" }, { paymentStatus: "paid" }, { paymentStatus: "refunded" }]) expect(toSendNow({ ...order, ...over })).toBe(0);
  });

  it("is the part the shop asked for, until it is here or the parcel is gone", () => {
    const cash = { ...order, paymentMethod: "cash_on_delivery", askedInAdvance: 500 };
    expect(toSendNow(cash)).toBe(500);
    expect(toSendNow({ ...cash, paidSoFar: 500 })).toBe(0);
    expect(toSendNow({ ...cash, status: "shipped" })).toBe(0);
    expect(toSendNow({ ...order, askedInAdvance: 500 })).toBe(500);
    expect(toSendNow({ ...order, askedInAdvance: 500, paidSoFar: 500 })).toBe(1700);
  });
});

describe("the names of the ways to pay", () => {
  const settings = { bankTransferEnabled: true, bankTransferDetails: "x" };

  it("says each wallet by its name", () => {
    expect(paymentOptions({ ...settings, payTo: [bank, wallet] }).map(({ label }) => label)).toEqual(["Cash on delivery", "Bank transfer or Easypaisa"]);
    expect(paymentNames({ ...settings, payTo: [wallet, { ...wallet, number: "2" }] })).toEqual(["Cash on delivery", "Easypaisa"]);
    expect(paymentWords({ ...settings, payTo: [bank, wallet] })).toBe("Cash on delivery, bank transfer or Easypaisa");
    expect(paymentWords({ ...settings })).toBe("Cash on delivery or bank transfer");
  });

  it("offers the same ways as the API", () => {
    for (const one of [settings, { ...settings, bankTransferDetails: " " }, { ...settings, cashOnDeliveryEnabled: false }, null]) expect(paymentOptions(one).map(({ value }) => value)).toEqual(availablePaymentMethods(one));
  });
});

describe("the accounts on the settings page", () => {
  const saved = { storeName: "Demo", bankTransferDetails: "Old Bank, 123" } as StoreSettings;

  it("keep the old words when the first account is added", () => {
    const form = formFromSettings(saved);
    expect(form.payNote).toBe("Old Bank, 123");
    expect(changesIn(form, saved)).toEqual({});
    const changes = changesIn({ ...form, payTo: [bank] }, saved);
    expect(changes).toEqual({ payTo: [bank], payNote: "Old Bank, 123" });
    expect(updateSettingsSchema.safeParse({ body: changes }).success).toBe(true);
  });

  it("are not saved without a name or a number", () => {
    expect(findProblem({ ...formFromSettings(saved), payTo: [{ ...bank, number: "1" }] }, saved)?.part).toBe("commerce");
    expect(findProblem({ ...formFromSettings(saved), payTo: [bank] }, saved)).toBe(null);
  });
});
