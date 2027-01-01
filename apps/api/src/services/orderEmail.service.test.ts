import { beforeEach, describe, expect, it, vi } from "vitest";

const sendEmail = vi.fn();
const ownerFind = vi.fn();
const settings = { current: null as Record<string, string> | null };

vi.mock("../config/env.js", () => ({ env: { storefrontUrl: "https://{slug}.example.com/", adminUrl: "https://admin.example.com" } }));
vi.mock("../models/settings.model.js", () => ({ SettingsModel: { findOne: () => ({ select: () => ({ lean: () => Promise.resolve(settings.current) }) }) } }));
const savedOrder = { current: null as { shopperLanguage: string } | null };
vi.mock("../models/order.model.js", () => ({ OrderModel: { findById: () => ({ select: () => ({ lean: () => Promise.resolve(savedOrder.current) }) }) } }));
vi.mock("../models/store.model.js", () => ({ StoreModel: { findById: () => ({ select: () => Promise.resolve({ name: "Demo", slug: "demo" }) }) } }));
vi.mock("../models/user.model.js", () => ({ UserModel: { find: (filter: unknown) => ({ select: () => ({ lean: () => Promise.resolve(ownerFind(filter)) }) }) } }));
vi.mock("../utils/mailer.js", () => ({ sendEmail }));

const { sendNewOrderAlert, sendOrderConfirmation, sendOrderStatusUpdate, sendReturnDecision } = await import("./orderEmail.service.js");

const order = {
  _id: "65f000000000000000abc123",
  storeId: "store-1",
  customerEmail: "jane@example.net",
  items: [
    { name: "Linen <b>Dress</b>", quantity: 2, total: 9180, selectedOptions: [{ optionLabel: "Select size", valueLabel: "M" }, { optionLabel: "Color", valueLabel: "Sage" }] },
    { name: "Scarf", quantity: 1, total: 1200, selectedOptions: [] }
  ],
  subtotal: 10380,
  deliveryFee: 0,
  discount: 380,
  totalAmount: 10000,
  paymentMethod: "cash_on_delivery",
  shippingAddress: "House 1 <script>\nLahore"
};
const sent = () => sendEmail.mock.calls[0]![0] as { to: string; subject: string; html: string; text: string; replyTo?: string };

beforeEach(() => {
  vi.clearAllMocks();
  sendEmail.mockResolvedValue(true);
  savedOrder.current = null;
  settings.current = { storeName: "Demo Boutique", currencySymbol: "Rs", supportEmail: "help@demo.pk" };
});

describe("emails of a shop in another country", () => {
  const shipped = { ...order, currency: "$", status: "shipped", deliveryNote: "Ring twice", tracking: { courier: "FedEx", number: "FX1", url: "https://fedex.example/FX1" } };

  it("reads as an American one from New York, and keeps the words of the owner", async () => {
    Object.assign(settings.current!, { country: "United States", currencySymbol: "$", storeEmail: "owner@demo.us" });
    const mine = { ...shipped, items: [{ name: "Grey parcel bag", quantity: 1, total: 12.5, selectedOptions: [{ optionLabel: "Colour", valueLabel: "Grey" }] }] };
    await sendOrderStatusUpdate(mine);
    await sendOrderStatusUpdate({ ...mine, status: "cancelled" });
    await sendOrderConfirmation(mine);
    await sendNewOrderAlert({ ...mine, customerName: "Sam", customerPhone: "1" });
    const texts = sendEmail.mock.calls.map(([mail]) => `${mail.subject}\n${mail.text}\n${mail.html}`);
    expect(texts[0]).toContain("Carrier: FedEx");
    expect(texts[0]).toContain("Follow the package");
    expect(texts[0]).toContain("Grey parcel bag");
    expect(texts[1]).toContain("was canceled");
    expect(texts[2]).toContain("$12.50");
    expect(texts[3]).toContain("Note for the carrier");
    expect(texts.join()).not.toMatch(/[{}](?!\s*[a-z-]+:)|cancelled|courier/);
  });

  it("stays British in London", async () => {
    Object.assign(settings.current!, { country: "United Kingdom", currencySymbol: "£" });
    await sendOrderStatusUpdate(shipped);
    expect(sent().text).toContain("Courier: FedEx");
    expect(sent().text).toContain("Follow the parcel");
  });
});

describe("sendOrderConfirmation", () => {
  it("tells the shopper what they ordered, including size and colour", async () => {
    await sendOrderConfirmation(order);
    expect(sent().to).toBe("jane@example.net");
    expect(sent().subject).toBe("Your Demo Boutique order ORD-ABC123");
    for (const part of ["× 2 (size: M, Color: Sage) - Rs 9,180", "Scarf × 1 - Rs 1,200", "Discount: -Rs 380", "Delivery: Free", "Total: Rs 10,000", "Cash on delivery", "https://demo.example.com/account"]) {
      expect(sent().text).toContain(part);
    }
    expect(sent().replyTo).toBe("help@demo.pk");
  });

  it("writes in the language the shopper used, and leads back to the shop in it", async () => {
    Object.assign(settings.current!, { language: "en", secondLanguage: "ur" });
    await sendOrderConfirmation({ ...order, shopperLanguage: "ur" });
    expect(sent().subject).toBe("Demo Boutique پر آپ کا آرڈر ORD-ABC123");
    expect(sent().text).toContain("https://demo.example.com/ur/account");
    // The owner has taken the second language away since.
    settings.current!.secondLanguage = "";
    await sendOrderConfirmation({ ...order, shopperLanguage: "ur" });
    expect((sendEmail.mock.calls[1]![0] as { subject: string }).subject).toBe("Your Demo Boutique order ORD-ABC123");
  });

  it("tells a bank-transfer customer where to send the money, and nobody else", async () => {
    settings.current!.bankTransferDetails = "Test Bank\nAccount <1234>";
    await sendOrderConfirmation({ ...order, paymentMethod: "bank_transfer" });
    expect(sent().text).toContain("Please send Rs 10,000 to:\nTest Bank\nAccount <1234>");
    expect(sent().text).toContain("Write ORD-ABC123 as the payment note");
    expect(sent().html).toContain("Test Bank<br>Account &lt;1234&gt;");
    sendEmail.mockClear();
    await sendOrderConfirmation(order);
    expect(sent().text).not.toContain("Test Bank");
  });

  it("repeats the note for the courier, and says nothing without one", async () => {
    await sendOrderConfirmation({ ...order, deliveryNote: "Near the <old> mosque" });
    expect(sent().text).toContain("Note for the courier:\nNear the <old> mosque");
    expect(sent().html).toContain("Near the &lt;old&gt; mosque");
    sendEmail.mockClear();
    await sendOrderConfirmation(order);
    expect(sent().text).not.toContain("Note for the courier");
  });

  it("says why it is cheaper, one line for each reason", async () => {
    await sendOrderConfirmation({ ...order, discountLines: [{ label: "Set: Summer look", amount: 300 }, { label: "Code EID", amount: 80 }] });
    expect(sent().text).toContain("Set: Summer look: -Rs 300\nCode EID: -Rs 80");
    expect(sent().text).not.toContain("Discount");
  });

  it("repeats the card of a gift, and tells the shop to wrap it", async () => {
    const gift = { isWrapped: true, message: "Dear <Ammi>,\nhappy birthday!" };
    await sendOrderConfirmation({ ...order, gift });
    expect(sent().text).toContain("It is a gift, and we wrap it.\nOn the card:\nDear <Ammi>,\nhappy birthday!");
    expect(sent().html).toContain("Dear &lt;Ammi&gt;,<br>happy birthday!");
    sendEmail.mockClear();
    settings.current!.storeEmail = "shop@demo.pk";
    await sendNewOrderAlert({ ...order, gift: { isWrapped: false, message: "" }, customerName: "Jane", customerPhone: "0300 0000000" });
    expect(sent().text).toContain("This is a gift. Please leave the prices out of the parcel.");
    expect(sent().text).not.toContain("On the card");
    sendEmail.mockClear();
    await sendOrderConfirmation({ ...order, gift: null });
    expect(sent().text).not.toContain("gift");
  });

  it("escapes everything a shopper or store typed", async () => {
    await sendOrderConfirmation(order);
    expect(sent().html).not.toMatch(/<script>|<b>Dress/);
    expect(sent().html).toContain("&lt;script&gt;<br>Lahore");
  });

  it("does not use the placeholder support address", async () => {
    settings.current = { storeName: "Demo", currencySymbol: "Rs", supportEmail: "support@example.com" };
    await sendOrderConfirmation(order);
    expect(sent().replyTo).toBeUndefined();
    expect(sent().text).not.toContain("support@example.com");
  });
});

describe("sendOrderStatusUpdate", () => {
  it("says the order is on its way and how much cash to keep ready", async () => {
    await sendOrderStatusUpdate({ ...order, status: "shipped" });
    expect(sent().subject).toBe("Your Demo Boutique order ORD-ABC123 is on its way");
    expect(sent().text).toContain("keep Rs 10,000 ready");
    expect(sent().text).toContain("size: M, Color: Sage");
    expect(sent().html).not.toMatch(/<b>Dress/);
  });

  it("does not ask for cash when the order was not cash on delivery, or was cancelled", async () => {
    await sendOrderStatusUpdate({ ...order, status: "shipped", paymentMethod: "bank_transfer" });
    await sendOrderStatusUpdate({ ...order, status: "cancelled" });
    for (const [mail] of sendEmail.mock.calls) expect((mail as { text: string }).text).not.toContain("ready for cash");
  });

  it("stays quiet for internal steps and test orders", async () => {
    await sendOrderStatusUpdate({ ...order, status: "pending" });
    await sendOrderStatusUpdate({ ...order, status: "processing" });
    await sendOrderStatusUpdate({ ...order, status: "shipped", source: "test" });
    expect(sendEmail).not.toHaveBeenCalled();
  });
});

describe("sendNewOrderAlert", () => {
  const placed = { ...order, customerName: "Jane <i>Doe</i>", customerPhone: "0300 123-4567", items: [{ ...order.items[0]!, sku: "LIN-01" }] };

  it("gives the store everything needed to pack and call, and replies to the shopper", async () => {
    settings.current = { storeName: "Demo Boutique", currencySymbol: "Rs", storeEmail: "shop@demo.pk", supportEmail: "help@demo.pk" };
    await expect(sendNewOrderAlert(placed)).resolves.toBe(true);
    expect(sendEmail).toHaveBeenCalledTimes(1);
    expect(sent()).toMatchObject({ to: "shop@demo.pk", replyTo: "jane@example.net", subject: "New order ORD-ABC123: Rs 10,000" });
    for (const part of ["SKU: LIN-01", "size: M", "0300 123-4567", "Cash on delivery", "https://admin.example.com/orders/65f000000000000000abc123"]) expect(sent().text).toContain(part);
    expect(sent().html).toContain('href="tel:03001234567"');
    expect(sent().html).not.toMatch(/<i>Doe|<script>|<b>Dress/);
    expect(ownerFind).not.toHaveBeenCalled();
  });

  it("writes to each active owner of this store while the store email is a placeholder", async () => {
    settings.current = { storeName: "Demo", currencySymbol: "Rs", storeEmail: "support@example.com" };
    ownerFind.mockReturnValue([{ email: "a@demo.pk" }, { email: "b@demo.pk" }]);
    await sendNewOrderAlert(placed);
    expect(sendEmail.mock.calls.map(([mail]) => (mail as { to: string }).to)).toEqual(["a@demo.pk", "b@demo.pk"]);
    expect(ownerFind).toHaveBeenCalledWith(expect.objectContaining({ storeId: "store-1", staffTier: "owner", isActive: true }));
  });
});

describe("following the parcel", () => {
  it("puts the courier details in the shipped email only", async () => {
    const tracking = { courier: "TCS <b>", number: "12345", url: "https://courier.example.com/?no=12345&x=1" };
    await sendOrderStatusUpdate({ ...order, status: "shipped", tracking });
    expect(sent().text).toContain("Courier: TCS <b>\nTracking number: 12345\nFollow the parcel: https://courier.example.com/?no=12345&x=1");
    expect(sent().html).toContain('Courier: TCS &lt;b&gt;<br>Tracking number: 12345<br><a href="https://courier.example.com/?no=12345&amp;x=1">Follow the parcel</a>');
    sendEmail.mockClear();
    await sendOrderStatusUpdate({ ...order, status: "delivered", tracking });
    expect(sent().text).not.toContain("12345");
  });

  it("sends a guest to the tracking page instead of an account they do not have", async () => {
    await sendOrderConfirmation({ ...order, isGuest: true });
    expect(sent().text).toContain("Track your order: https://demo.example.com/track-order?order=ORD-ABC123");
    expect(sent().text).not.toContain("/account");
  });
});

describe("sendReturnDecision", () => {
  const request = { storeId: "store-1", orderId: order._id, customerEmail: order.customerEmail, requestNumber: "RET-2026-000001", requestType: "return", requestStatus: "rejected", rejectionReason: "Worn <b>", refundedAmount: 0, items: [{ name: "Scarf", quantity: 1 }] };

  it("explains a rejection and links to the order", async () => {
    await sendReturnDecision(request);
    expect(sent().subject).toBe("Your Demo Boutique return RET-2026-000001 could not be accepted");
    expect(sent().text).toContain("Reason: Worn <b>");
    expect(sent().html).toContain("Worn &lt;b&gt;");
    expect(sent().text).toContain("https://demo.example.com/track-order?order=ORD-ABC123");
  });

  it("says how much was refunded, and shows a reason only for a rejection", async () => {
    await sendReturnDecision({ ...request, requestStatus: "refunded", refundedAmount: 1200 });
    expect(sent().text).toContain("Refund: Rs 1,200");
    expect(sent().text).not.toContain("Reason");
  });

  it("names an exchange, and works for a request without an order", async () => {
    await sendReturnDecision({ ...request, requestStatus: "approved", requestType: "exchange", orderId: null });
    expect(sent().subject).toBe("Your Demo Boutique exchange RET-2026-000001 is accepted");
    expect(sent().text).not.toContain("track-order");
  });

  it("stays quiet for internal steps", async () => {
    for (const requestStatus of ["pending", "under_review", "item_received", "closed"]) await sendReturnDecision({ ...request, requestStatus });
    expect(sendEmail).not.toHaveBeenCalled();
  });
});
