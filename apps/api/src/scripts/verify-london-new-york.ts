/**
 * A shop in London and one in New York, from the day they open to the invoice, over real HTTP. Each has the
 * words, prices, taxes, days and ways to pay of its own country, on every page and in every email, and nothing
 * sounds like another one. Works in its own temporary stores. No email leaves this computer.
 *
 *   pnpm --filter @shoppilot/api run verify london
 */
import nodemailer from "nodemailer";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { env } from "../config/env.js";
import { tenantContextStorage } from "../context/tenant-context.js";
import { OrderModel } from "../models/order.model.js";
import { SettingsModel } from "../models/settings.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { openShop } from "../services/openShop.service.js";
import { sendGiftCard, sendNewOrderAlert, sendOrderConfirmation, sendOrderStatusUpdate } from "../services/orderEmail.service.js";
import { openShopSchema } from "../validators/store.validation.js";
import { removeTestStore } from "./removeTestStore.js";

const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:4000";

const same = (actual: unknown, expected: unknown, message: string) => {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`FAILED: ${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  console.log(`PASSED: ${message}`);
};

type Mail = { to: string; subject: string; html: string; text: string };
const mails: Mail[] = [];
// Instead of a mail server: what would be sent is only read here.
nodemailer.createTransport = (() => ({ sendMail: async (mail: Mail) => void mails.push(mail) })) as unknown as typeof nodemailer.createTransport;
env.smtpHost = "nowhere";
env.smtpPort = 1;

/** What the code reads, and nobody else. */
const notWords = /^(?:_?id|slug|key|type|kind|image|images|url|href|look|currency|optionId|optionSignature|highlightStyle|fontFamily|timezone|createdAt|updatedAt)$|(?:Id|Url|Key|Color|Image)$/;
const textsIn = (value: unknown): string[] =>
  typeof value === "string" ? (/^https?:|^\/|^#/.test(value) || !/[A-Z ]/.test(value) ? [] : [value]) : value && typeof value === "object" ? Object.entries(value).flatMap(([key, each]) => (notWords.test(key) ? [] : textsIn(each))) : [];

const pakistani = "eid|lawn|dupatta|gharara|sarees?|mehndi|nikah|khaddar|lahore|karachi|easypaisa|jazzcash|PKR|Rs|cash on delivery|NTN|GST";
type Place = {
  country: string; city: string; type: "clothes" | "shoes"; symbol: string; phone: string; foreign: RegExp;
  tax: { name: string; rate: number; isIncluded: boolean; province: string };
  address: { shippingAddress: string; city: string; region?: string; postcode: string };
  written: string; account: string; taxNumber: string; day: string;
};

const places: Place[] = [
  {
    country: "United Kingdom", city: "London", type: "clothes", symbol: "£", phone: "+44 20 7946 0000",
    foreign: new RegExp(`\\b(?:${pakistani}|colors?|gray|jewelry|favorites?|ZIP code|sales tax|canceled)\\b|[$₹]`, "i"),
    tax: { name: "VAT", rate: 20, isIncluded: true, province: "" },
    address: { shippingAddress: "12 High Street", city: "London", postcode: "sw1a1aa" },
    written: "12 High Street, London, SW1A 1AA", account: "20-00-00 55779911", taxNumber: "GB 123 4567 89", day: "31 January 2027"
  },
  {
    country: "United States", city: "New York", type: "shoes", symbol: "$", phone: "(212) 555-0123",
    foreign: new RegExp(`\\b(?:${pakistani}|colou?r?s?(?<!color|colors)|\\w*colour\\w*|grey|jewellery|favourites?|postcode|parcels?|couriers?|cancelled|VAT|\\d+(?:\\.\\d+)? (?:cm|ml|kg))\\b|[£₹]`, "i"),
    tax: { name: "Sales tax", rate: 8.875, isIncluded: false, province: "NY" },
    address: { shippingAddress: "12 Main Street", city: "Brooklyn", region: "New York", postcode: "11201" },
    written: "12 Main Street, Brooklyn, NY 11201", account: "021000021 55779911", taxNumber: "", day: "January 31, 2027"
  }
];

type Line = { label: string; amount: number; included: boolean };
type Summary = { subtotal: number; deliveryFee: number; totalAmount: number; tax: { lines: Line[]; byRegion: boolean; waiting: string[] }; delivery: { countries: string[] } };
type Placed = { order: { _id: string; shippingAddress: string; totalAmount: number } };
type Invoice = { currency: string; grandTotal: number; taxBreakdown: Line[]; shippingAddress: { addressLine1: string } };

const useShop = async (place: Place, stamp: number, actor: { userId: string }) => {
  const { country, tax, symbol } = place;
  const taxLabel = `${tax.name} (${tax.rate}%)`;
  const slug = `verify-${place.city.toLowerCase().replace(" ", "-")}-${stamp}`;
  const wish = openShopSchema.parse({
    body: { type: place.type, look: "fine", primaryColor: "#17392f", secondaryColor: "#927034", name: `${place.city} Test`, slug, country, phone: place.phone, email: "", owner: { name: "Olga Owner", email: `${slug}@example.invalid` } }
  }).body;
  const { store, owner } = await openShop(wish, actor);

  try {
    let visitor = 0;
    const send = async <T>(method: string, path: string, body?: unknown, token = "") => {
      // Each request comes from another visitor, so the limit for one of them does not count here.
      visitor += 1;
      const response = await fetch(`${API_BASE_URL}/api${path}`, {
        method,
        headers: { "Content-Type": "application/json", "x-store-slug": slug, "x-forwarded-for": `10.12.${symbol.charCodeAt(0) % 250}.${(visitor % 250) + 1}`, ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: body === undefined ? undefined : JSON.stringify(body)
      });
      const answer = (await response.json()) as { message?: string; data?: T; errors?: Array<{ field: string }> };
      return { status: response.status, message: answer.message ?? "", fields: (answer.errors ?? []).map(({ field }) => field), data: answer.data as T };
    };
    const must = async <T>(method: string, path: string, body?: unknown, token = "") => {
      const answer = await send<T>(method, path, body, token);
      if (answer.status >= 400) throw new Error(`FAILED: ${method} ${path} answered ${answer.status}: ${answer.message}`);
      return answer.data;
    };
    const sayNothingForeign = (value: unknown, where: string) => same(textsIn(value).filter((text) => place.foreign.test(text)).slice(0, 5), [], `${place.city}: ${where} says nothing from another country`);

    // --- 1. What a visitor reads on the first day ---
    const pages = ["/settings", "/navigation/active?location=header", "/navigation/active?location=footer", "/cms/announcement-bar", "/categories?page=1&limit=100", "/collections?page=1&limit=20&isActive=true", "/products?page=1&limit=50&isActive=true", "/products/filters", "/page-sections/active?pageKey=home", "/cms/public/pages/home/sections/hero", "/reviews/testimonials?limit=6", "/faqs/active?limit=100", "/finder", "/shipping/zones/active"];
    for (const page of pages) {
      const answer = await must<{ filters?: { names?: unknown } }>("GET", page);
      // "Colour" above the filter is a word of ours. The store says it as people do there.
      if (answer.filters) delete answer.filters.names;
      sayNothingForeign(answer, page.split("?")[0]!);
    }

    const { token } = await must<{ token: string }>("POST", "/auth/login", { email: owner.email, password: owner.password });
    const me = await must<{ user: { storeCountry: string } }>("GET", "/auth/me", undefined, token);
    same(me.user.storeCountry, country, `${place.city}: the admin knows where the shop is`);
    sayNothingForeign(await must("GET", "/analytics/onboarding", undefined, token), "the list of first steps");

    // --- 2. The owner makes it their own ---
    await must("DELETE", "/products/samples", undefined, token);
    const { rules, region } = await must<{ rules: unknown[]; region: { label: string; choices: string[][] } | null }>("GET", "/tax/rules", undefined, token);
    same([rules.length, region?.label ?? null, region?.choices.some(([name]) => name === "NY") ?? false], [0, tax.province ? "State" : null, Boolean(tax.province)], `${place.city}: the owner ${tax.province ? "can choose a state" : "is asked for no state"} for a tax`);
    await must("POST", "/tax/rules", { name: tax.name, ruleType: tax.province ? "sales_tax" : "vat", calculationType: "percentage", rate: tax.rate, priceMode: tax.isIncluded ? "inclusive" : "exclusive", country, province: tax.province }, token);
    const { category } = await must<{ category: { _id: string } }>("POST", "/categories", { name: "Scarves", slug: `scarves-${stamp}` }, token);
    const { product } = await must<{ product: { _id: string } }>("POST", "/products", { name: "Silk scarf", slug: `silk-scarf-${stamp}`, category: category._id, price: 40, stock: 20, sku: `SILK-${stamp}`, description: "Soft silk." }, token);
    await must("PATCH", "/settings", { taxEnabled: true, taxNumber: place.taxNumber, payTo: [{ kind: "bank", name: "Test Bank", title: `${place.city} Test`, number: place.account }], isStoreActive: true }, token);

    // --- 3. A shopper looks at the price, and orders ---
    const bag = async () => (await must<{ guestToken: string }>("POST", "/cart", { product: product._id, quantity: 1 })).guestToken;
    const summaryOf = async (asked: object) => must<Summary>("POST", "/checkout/summary", { paymentMethod: "bank_transfer", ...asked }, await bag());
    const first = await summaryOf({});
    const { settings } = await must<{ settings: { taxNumber: string; currencySymbol: string; cashOnDeliveryEnabled: boolean; bankTransferEnabled: boolean; returnDays: number } }>("GET", "/settings");
    same([first.delivery.countries, settings.cashOnDeliveryEnabled, settings.bankTransferEnabled], [[country], false, true], `${place.city}: nobody is offered to pay at the door`);
    same(settings.returnDays, country === "United Kingdom" ? 14 : 0, `${place.city}: a buyer has the days to send something back that the law gives there`);
    const whole = first.subtotal + first.deliveryFee;
    if (tax.province) {
      same([first.tax.lines, first.tax.waiting, first.totalAmount], [[], [tax.name], whole], `${place.city}: before the state is known the tax is announced, and not in the total`);
      const [home, other] = [await summaryOf({ region: "New York" }), await summaryOf({ region: "NJ" })];
      same([home.tax.lines.map(({ label, amount, included }) => [label, amount, included]), home.totalAmount], [[[taxLabel, 3.55, false]], Math.round((whole + 3.55) * 100) / 100], `${place.city}: in the state of the shop the tax comes on top`);
      same([other.tax.lines, other.tax.waiting, other.totalAmount], [[], [], whole], `${place.city}: another state pays none`);
    } else {
      same([first.tax.lines.map(({ label, included }) => [label, included]), first.tax.waiting, first.totalAmount], [[[taxLabel, true]], [], whole], `${place.city}: the price already has the tax in it`);
    }

    const person = { customerName: "Sam Carter", customerEmail: `sam-${stamp}@example.invalid`, customerPhone: place.phone, ...place.address };
    const atTheDoor = await send("POST", "/checkout", { ...person, paymentMethod: "cash_on_delivery" }, await bag());
    same(atTheDoor.status, 400, `${place.city}: and nobody can order that way`);
    const noCode = await send("POST", "/checkout", { ...person, postcode: "", paymentMethod: "bank_transfer" }, await bag());
    same([noCode.status, noCode.fields, place.foreign.test(noCode.message)], [400, ["postcode"], false], `${place.city}: an address without its code is not whole (${noCode.message})`);
    const { order } = await must<Placed>("POST", "/checkout", { ...person, paymentMethod: "bank_transfer" }, await bag());
    same([order.shippingAddress, order.totalAmount], [place.written, tax.province ? Math.round((whole + 3.55) * 100) / 100 : whole], `${place.city}: the order has the address as people write it there`);

    // --- 4. The invoice ---
    const { invoice } = await must<{ invoice: Invoice }>("POST", `/invoices/order/${order._id}`, undefined, token);
    same([invoice.shippingAddress.addressLine1, invoice.grandTotal, invoice.taxBreakdown.map(({ label }) => label)], [place.written, order.totalAmount, [taxLabel]], `${place.city}: the invoice has the same address, total and tax`);
    same([settings.taxNumber, settings.currencySymbol], [place.taxNumber, symbol], `${place.city}: and the number and the money of the shop`);

    // --- 5. The emails ---
    await tenantContextStorage.run({ storeId: store.id, role: null, userId: null, isPlatformAdmin: false }, async () => {
      mails.length = 0;
      const saved = (await OrderModel.findById(order._id).lean())!;
      const mine = { ...saved, customerEmail: "sam@shopper.local", deliveryNote: "Ring twice" };
      await sendOrderConfirmation(mine);
      await sendOrderStatusUpdate({ ...mine, status: "confirmed" });
      await sendOrderStatusUpdate({ ...mine, status: "shipped", tracking: { courier: "FedEx", number: "FX123", url: "https://www.fedex.com/track?n=FX123" } });
      await sendOrderStatusUpdate({ ...mine, status: "delivered" });
      await sendOrderStatusUpdate({ ...mine, status: "cancelled" });
      await sendOrderStatusUpdate({ ...mine, status: "cancelled", cameBack: {} });
      await sendGiftCard({ storeId: store.id, code: "GC-TEST-TEST", left: 25, kind: "present", email: "sam@shopper.local", validUntil: new Date("2027-01-31T17:00:00Z") });
      const shopper = mails.length;
      await SettingsModel.updateOne({}, { storeEmail: "olga@owner.local" });
      await sendNewOrderAlert(mine);
      same([shopper, mails.length, mails.at(-1)!.to], [7, 8, "olga@owner.local"], `${place.city}: all emails are written`);

      for (const mail of mails) {
        const text = `${mail.subject}\n${mail.text}\n${mail.html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ")}`.replace(/https?:\S+/g, "");
        same([place.foreign.exec(text)?.[0] ?? "", /[£$] \d|[{}]/.test(text)], ["", false], `${place.city}: the email “${mail.subject}” reads as one from there`);
      }
      const gift = mails.find(({ text }) => text.includes("GC-TEST-TEST"))!;
      same([gift.text.includes(place.day), gift.text.includes(`${symbol}25`)], [true, true], `${place.city}: a day is written as “${place.day}”`);
      same(mails.some(({ text }) => text.includes("FedEx") && text.includes("FX123")), true, `${place.city}: the email about the way names who brings it`);
    });
  } finally {
    await removeTestStore(store);
  }
};

const run = async () => {
  await connectDatabase();
  const stamp = Date.now();
  const platformAdmin = await UserModel.create({ name: "Verify Platform", email: `verify-london-platform-${stamp}@example.invalid`, password: `Verify-${stamp}`, role: "platform_admin" });
  try {
    for (const place of places) await useShop(place, stamp, { userId: platformAdmin.id });
    same(await StoreModel.countDocuments({ slug: new RegExp(`-${stamp}$`) }), 0, "nothing of the two shops stays behind");
  } finally {
    await UserModel.deleteOne({ _id: platformAdmin._id }).setOptions({ skipTenantScope: true });
  }
};

run()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
