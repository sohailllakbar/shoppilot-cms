import { env } from "../config/env.js";
import { discountLinesOf, type DiscountLine } from "./discountLines.js";
import { speaker, type EmailSentence, type Speaker } from "./email-words.js";
import { inAmerican, priceText } from "./habits.js";
import { roundMoney } from "./money.js";
import { cardsInUse, type CreditLine } from "./order-credits.js";

const escapeHtml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Emails to the team are in English. One to a shopper has a speaker, and is turned around for Urdu and Arabic. */
const wrapHtml = (title: string, bodyHtml: string, sender = "ShopPilot CMS", { html, language, isRtl }: Speaker = speaker()) => `
<div${isRtl ? ` lang="${language}" dir="rtl"` : ""} style="font-family: -apple-system, Segoe UI, Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; color: #1b1912;${isRtl ? " text-align: right; font-size: 16px; line-height: 1.8;" : ""}">
  <h1 style="font-size: 20px; margin: 0 0 16px;">${escapeHtml(title)}</h1>
  ${bodyHtml}
  <p style="margin-top: 32px; font-size: 12px; color: #8b8574;">${html("Sent by {store}.", { store: escapeHtml(sender) })}</p>
</div>`;

const credentialsRow = (label: string, value: string) =>
  `<p style="margin: 4px 0; font-family: monospace; font-size: 14px;"><strong>${escapeHtml(label)}:</strong> ${escapeHtml(value)}</p>`;

export const storeAdminWelcomeEmail = ({
  storeName,
  email,
  password
}: {
  storeName: string;
  email: string;
  password: string;
}) => {
  const loginUrl = `${env.adminUrl}/login`;

  return {
    subject: `Your admin login for ${storeName}`,
    html: wrapHtml(`Welcome to ${storeName}`, `
      <p>An admin account was created for you on ShopPilot CMS.</p>
      <div style="background: #f6f4ef; border-radius: 12px; padding: 16px; margin: 16px 0;">
        ${credentialsRow("Email", email)}
        ${credentialsRow("Password", password)}
      </div>
      <p>Sign in at <a href="${loginUrl}">${loginUrl}</a> and change your password after your first login.</p>
    `),
    text: `An admin account was created for you on ${storeName}.\n\nEmail: ${email}\nPassword: ${password}\n\nSign in at ${loginUrl}`
  };
};

export const passwordResetEmail = ({
  storeName,
  email,
  password
}: {
  storeName: string;
  email: string;
  password: string;
}) => {
  const loginUrl = `${env.adminUrl}/login`;

  return {
    subject: `Your ${storeName} admin password was reset`,
    html: wrapHtml("Password reset", `
      <p>Your admin password for <strong>${escapeHtml(storeName)}</strong> was just reset.</p>
      <div style="background: #f6f4ef; border-radius: 12px; padding: 16px; margin: 16px 0;">
        ${credentialsRow("Email", email)}
        ${credentialsRow("New password", password)}
      </div>
      <p>Sign in at <a href="${loginUrl}">${loginUrl}</a> and change this password after logging in.</p>
      <p>If you didn't expect this, contact the store owner right away.</p>
    `),
    text: `Your admin password for ${storeName} was just reset.\n\nEmail: ${email}\nNew password: ${password}\n\nSign in at ${loginUrl}\n\nIf you didn't expect this, contact the store owner right away.`
  };
};

/** About somebody's own sign-in, without anything secret in it. */
export const accountNoticeEmail = ({ title, text }: { title: string; text: string }) => ({
  subject: title,
  html: wrapHtml(title, `<p>${escapeHtml(text)}</p><p>Sign in at <a href="${env.adminUrl}/login">${env.adminUrl}/login</a>.</p>`),
  text: `${text}\n\nSign in at ${env.adminUrl}/login`
});

const linkEnds = "This link works once and expires in {minutes} minutes. If you did not ask for it, you can ignore this email.";

export const customerPasswordResetEmail = ({ storeName, url, minutes, speak = speaker() }: { storeName: string; url: string; minutes: number; speak?: Speaker }) => ({
  subject: speak.subject("Reset your {store} password", { store: storeName }),
  html: wrapHtml(speak.say("Reset your password"), `
      <p>${speak.html("Someone asked to reset the password for your {store} account.", { store: escapeHtml(storeName) })}</p>
      <p style="margin: 24px 0;"><a href="${escapeHtml(url)}" style="background: #0f172a; color: #ffffff; padding: 12px 24px; border-radius: 999px; text-decoration: none;">${speak.html("Choose a new password")}</a></p>
      <p>${speak.html(linkEnds, { minutes })}</p>
    `, storeName, speak),
  text: `${speak.say("Someone asked to reset the password for your {store} account.", { store: storeName })}\n\n${speak.say("Choose a new password")}: ${url}\n\n${speak.say(linkEnds, { minutes })}`
});

export type OrderEmailDetails = {
  orderNumber: string;
  items: Array<{ name: string; quantity: number; total: number; sku?: string | null; selectedOptions?: Array<{ optionLabel: string; valueLabel: string }> | null }>;
  subtotal: number;
  deliveryFee: number;
  discount: number;
  couponCode?: string | null;
  discountLines?: DiscountLine[] | null;
  taxLines?: Array<{ label: string; amount: number; included: boolean }> | null;
  totalAmount: number;
  /** What was paid in advance, or with gift cards. */
  paidSoFar?: number | null;
  credits?: CreditLine[] | null;
  paymentMethod: string;
  paymentStatus?: string;
  shippingAddress: string;
  deliveryNote?: string | null;
  gift?: { isWrapped?: boolean | null; message?: string | null } | null;
  tracking?: { courier?: string | null; number?: string | null; url?: string | null } | null;
};

const freeGift = " (free gift)";

/** The name of a product as an order keeps it, in the language of the shopper. */
const itemName = (name: string, speak: Speaker) => (name.endsWith(freeGift) ? speak.say("{name} (free gift)", { name: speak.name(name.slice(0, -freeGift.length)) }) : speak.name(name));

const orderLine = (item: OrderEmailDetails["items"][number], speak: Speaker) => ({
  title: `${itemName(item.name, speak)} × ${item.quantity}`,
  options: (item.selectedOptions ?? []).map((option) => `${speak.name(option.optionLabel.replace(/^(select|choose)\s+/i, ""))}: ${speak.name(option.valueLabel)}`).join(speak.isRtl ? "، " : ", ")
});

const paymentLabels: Record<string, string> = { cash_on_delivery: "Cash on delivery", bank_transfer: "Bank transfer", card: "Card", cash: "Cash", store_credit: "Gift card" };
/** An order by card is only written about once the money is there. */
const isPaidByCard = ({ paymentMethod, paymentStatus }: OrderEmailDetails) => paymentMethod === "card" && paymentStatus === "paid";

/** For the shopper, or for the person who packs it. */
/** What a person typed. An English address in an Urdu email keeps its own direction, and with it the place of its full stop. */
const typed = (text: string, { isRtl }: Speaker) => {
  const lines = escapeHtml(text).replace(/\r?\n/g, "<br>");
  return isRtl ? `<bdi>${lines}</bdi>` : lines;
};

type GiftIntro = { wrapped: string; plain: string };
const giftHtml = (gift: OrderEmailDetails["gift"], intro: GiftIntro, speak: Speaker) =>
  gift ? `<div style="border: 1px solid #cbd5e1; padding: 16px; margin: 16px 0;"><strong>${gift.isWrapped ? intro.wrapped : intro.plain}</strong>${gift.message ? `<br><br>${speak.html("On the card:")}<br><em>${typed(gift.message, speak)}</em>` : ""}</div>` : "";
const giftPlainText = (gift: OrderEmailDetails["gift"], intro: GiftIntro, speak: Speaker) => (gift ? `${gift.isWrapped ? intro.wrapped : intro.plain}${gift.message ? `\n${speak.say("On the card:")}\n${gift.message}` : ""}` : "");
const giftForShopper = (speak: Speaker): GiftIntro => ({ wrapped: speak.say("It is a gift, and we wrap it."), plain: speak.say("It is a gift.") });
const giftForPacker = { wrapped: "This is a gift. Please wrap it, and leave the prices out of the parcel.", plain: "This is a gift. Please leave the prices out of the parcel." };

const moneyIn = (currency: string) => (value: number) => priceText(currency, value);

const discountName = (label: string, speak: Speaker) => {
  const code = /^Discount \((.+)\)$/.exec(label)?.[1];
  return code ? speak.say("Discount ({code})", { code }) : speak.name(label);
};

type TotalLine = [label: string, amount: string, isTotal?: true];

/** What gift cards pay, and what they leave. */
const creditLines = (order: OrderEmailDetails, money: (value: number) => string, speak: Speaker): TotalLine[] => {
  const used = cardsInUse(order);
  if (!used.length) return [];
  const minus = (amount: number) => (speak.isRtl ? `\u2066-${money(amount)}\u2069` : `-${money(amount)}`);
  return [
    ...used.map(({ end, amount }): TotalLine => [speak.say("Gift card …{end}", { end }), minus(amount)]),
    [speak.say(isPaidByCard(order) ? "Paid by card" : "Left to pay"), money(roundMoney(used.reduce((left, { amount }) => left - amount, order.totalAmount))), true]
  ];
};

const orderTotals = (order: OrderEmailDetails, money: (value: number) => string, speak: Speaker): TotalLine[] => [
  [speak.name("Subtotal"), money(order.subtotal)],
  ...discountLinesOf(order).map(({ label, amount }): TotalLine => [discountName(label, speak), speak.isRtl ? `\u2066-${money(amount)}\u2069` : `-${money(amount)}`]),
  [speak.name("Delivery"), order.deliveryFee > 0 ? money(order.deliveryFee) : speak.name("Free")],
  ...(order.taxLines ?? []).filter((line) => !line.included).map((line): TotalLine => [speak.name(line.label), money(line.amount)]),
  [speak.name("Total"), money(order.totalAmount), true],
  ...(order.taxLines ?? []).filter((line) => line.included).map((line): TotalLine => [speak.say("Includes {tax}", { tax: speak.name(line.label) }), money(line.amount)]),
  ...creditLines(order, money, speak)
];

const tableRow = (name: string, amount: string, isRtl: boolean, style = "") =>
  `<tr><td style="padding: ${isRtl ? "8px 0 8px 12px" : "8px 12px 8px 0"}; vertical-align: top; ${style}">${name}</td><td style="padding: 8px 0; text-align: ${isRtl ? "left" : "right"}; vertical-align: top; white-space: nowrap; ${style}">${amount}</td></tr>`;

const orderTables = (lines: Array<{ title: string; options: string; total: string }>, totals: TotalLine[], { isRtl }: Speaker) => `
      <table role="presentation" style="width: 100%; border-collapse: collapse; font-size: 14px; border-top: 1px solid #e2e8f0;">
        ${lines.map((line) => tableRow(`${escapeHtml(line.title)}${line.options ? `<br><span style="color: #64748b;">${escapeHtml(line.options)}</span>` : ""}`, escapeHtml(line.total), isRtl)).join("")}
      </table>
      <table role="presentation" style="width: 100%; border-collapse: collapse; font-size: 14px; border-top: 1px solid #e2e8f0;">
        ${totals.map(([label, value, isTotal]) => tableRow(escapeHtml(label), escapeHtml(value), isRtl, isTotal ? "font-weight: 700; font-size: 16px;" : "")).join("")}
      </table>`;

const orderTablesText = (lines: Array<{ title: string; options: string; total: string }>, totals: TotalLine[]) => [
  lines.map((line) => `${line.title}${line.options ? ` (${line.options})` : ""} - ${line.total}`).join("\n"),
  totals.map(([label, value]) => `${label}: ${value}`).join("\n")
];

type OrdersLink = { label: "Track your order" | "View your orders"; url: string };

const helpLine = (supportEmail: string, speak: Speaker) => (supportEmail ? speak.say("Questions? Reply to this email or write to {email}.", { email: supportEmail }) : "");
const plainList = (lines: string[], { isRtl }: Speaker) => `<ul style="margin: 0; padding-${isRtl ? "right" : "left"}: 20px; font-size: 14px; line-height: 1.7;">${lines.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}</ul>`;

const ordersButton = ({ label, url }: OrdersLink, speak: Speaker) =>
  `<p style="margin: 24px 0;"><a href="${escapeHtml(url)}" style="background: #0f172a; color: #ffffff; padding: 12px 24px; border-radius: 999px; text-decoration: none;">${speak.html(label)}</a></p>`;

export const orderConfirmationEmail = ({
  storeName,
  currency,
  supportEmail,
  ordersLink,
  bankDetails,
  order,
  speak = speaker()
}: {
  storeName: string;
  currency: string;
  supportEmail: string;
  ordersLink: OrdersLink;
  /** Where to send the money. Only used for bank-transfer orders. */
  bankDetails: string;
  order: OrderEmailDetails;
  speak?: Speaker;
}) => {
  const { say, html } = speak;
  const money = moneyIn(currency);
  const number = escapeHtml(order.orderNumber);
  const lines = order.items.map((item) => ({ ...orderLine(item, speak), total: money(item.total) }));
  const totals = orderTotals(order, money, speak);
  const payment = isPaidByCard(order) ? say("Paid by card") : speak.name(paymentLabels[order.paymentMethod] ?? order.paymentMethod);
  const transfer = order.paymentMethod === "bank_transfer" && bankDetails ? { intro: say("Please send {amount} to:", { amount: money(roundMoney(order.totalAmount - (order.paidSoFar ?? 0))) }), note: say("Write {number} as the payment note, so we know it is yours. When you have sent it, open your order with the button below and write the number of the transfer there. Then we can look for it at once.", { number: order.orderNumber }) } : null;
  const help = helpLine(supportEmail, speak);

  return {
    subject: speak.subject("Your {store} order {number}", { store: storeName, number: order.orderNumber }),
    html: wrapHtml(say("Thank you for your order"), `
      <p>${html("We have received your order {number}.", { number: `<strong>${number}</strong>` })}</p>${orderTables(lines, totals, speak)}
      <p><strong>${html("Payment")}:</strong> ${escapeHtml(payment)}</p>
      ${transfer ? `<div style="background: #fffbeb; border: 1px solid #fcd34d; padding: 16px; margin: 16px 0;"><strong>${escapeHtml(transfer.intro)}</strong><br>${typed(bankDetails, speak)}<br><br>${escapeHtml(transfer.note)}</div>` : ""}
      <p><strong>${html("Deliver to")}:</strong><br>${typed(order.shippingAddress, speak)}</p>
      ${giftHtml(order.gift, giftForShopper(speak), speak)}
      ${order.deliveryNote ? `<p><strong>${html("Note for the courier")}:</strong><br>${typed(order.deliveryNote, speak)}</p>` : ""}
      ${ordersButton(ordersLink, speak)}
      ${help ? `<p>${escapeHtml(help)}</p>` : ""}
    `, storeName, speak),
    text: [
      `${say("Thank you for your order")}${speak.language === "ur" ? "۔" : "."} ${say("We have received your order {number}.", { number: order.orderNumber })}`,
      ...orderTablesText(lines, totals),
      `${say("Payment")}: ${payment}`,
      transfer ? `${transfer.intro}\n${bankDetails}\n\n${transfer.note}` : "",
      `${say("Deliver to")}:\n${order.shippingAddress}`,
      giftPlainText(order.gift, giftForShopper(speak), speak),
      order.deliveryNote ? `${say("Note for the courier")}:\n${order.deliveryNote}` : "",
      `${say(ordersLink.label)}: ${ordersLink.url}`,
      help
    ].filter(Boolean).join("\n\n")
  };
};

const statusMessages = {
  confirmed: { subject: "Your {store} order {number} is confirmed", title: "Your order is confirmed", text: "Good news: we have confirmed your order and will prepare it for delivery." },
  shipped: { subject: "Your {store} order {number} is on its way", title: "Your order is on its way", text: "Your order has been handed over for delivery." },
  delivered: { subject: "Your {store} order {number} was delivered", title: "Your order was delivered", text: "Your order is marked as delivered. We hope you love it." },
  cancelled: { subject: "Your {store} order {number} was cancelled", title: "Your order was cancelled", text: "Your order has been cancelled and will not be delivered. If you did not expect this, or you have already paid, please contact us." }
} as const satisfies Record<string, { subject: EmailSentence; title: EmailSentence; text: EmailSentence }>;

/** For a parcel nobody took. It may have been a mistake of the courier, so the door stays open. */
const cameBackMessage = { subject: "Your {store} order {number} came back to us", title: "Your parcel came back to us", text: "We could not hand over your order, and the parcel came back to us. If you still want it, or if something was wrong, please write to us." } as const;

export const isEmailedStatus = (status: string): status is keyof typeof statusMessages => Object.hasOwn(statusMessages, status);

export const orderStatusEmail = ({
  storeName,
  currency,
  supportEmail,
  ordersLink,
  order,
  status,
  hasComeBack = false,
  speak = speaker()
}: {
  storeName: string;
  currency: string;
  supportEmail: string;
  ordersLink: OrdersLink;
  order: OrderEmailDetails;
  status: keyof typeof statusMessages;
  hasComeBack?: boolean;
  speak?: Speaker;
}) => {
  const { say, html } = speak;
  const message = hasComeBack ? cameBackMessage : statusMessages[status];
  const lines = order.items.map((item) => orderLine(item, speak)).map((line) => `${line.title}${line.options ? ` (${line.options})` : ""}`);
  // The courier collects cash at the door, so the amount is worth repeating before it arrives.
  const cash = status === "shipped" && order.paymentMethod === "cash_on_delivery" ? say("Please keep {amount} ready for cash on delivery.", { amount: moneyIn(currency)(roundMoney(order.totalAmount - (order.paidSoFar ?? 0))) }) : "";
  const parcel = status === "shipped" ? order.tracking : null;
  const parcelLines = [parcel?.courier ? say("Courier: {courier}", { courier: parcel.courier }) : "", parcel?.number ? say("Tracking number: {number}", { number: parcel.number }) : ""].filter(Boolean);
  const help = helpLine(supportEmail, speak);

  return {
    subject: speak.subject(message.subject, { store: storeName, number: order.orderNumber }),
    html: wrapHtml(say(message.title), `
      <p>${html(message.text)}</p>
      ${cash ? `<p><strong>${escapeHtml(cash)}</strong></p>` : ""}
      ${parcelLines.length || parcel?.url ? `<p>${[...parcelLines.map(escapeHtml), ...(parcel?.url ? [`<a href="${escapeHtml(parcel.url)}">${html("Follow the parcel")}</a>`] : [])].join("<br>")}</p>` : ""}
      <p style="margin-bottom: 4px;"><strong>${html("Order {number}", { number: escapeHtml(order.orderNumber) })}</strong></p>
      ${plainList(lines, speak)}
      ${ordersButton(ordersLink, speak)}
      ${help ? `<p>${escapeHtml(help)}</p>` : ""}
    `, storeName, speak),
    text: [say(message.text), cash, [...parcelLines, parcel?.url ? `${say("Follow the parcel")}: ${parcel.url}` : ""].filter(Boolean).join("\n"), `${say("Order {number}", { number: order.orderNumber })}\n${lines.join("\n")}`, `${say(ordersLink.label)}: ${ordersLink.url}`, help].filter(Boolean).join("\n\n")
  };
};

/** The shop has looked for the money a customer wrote about. */
export const paymentAnswerEmail = ({ storeName, currency, supportEmail, orderLink, payment, isHere, speak = speaker() }: {
  storeName: string;
  currency: string;
  supportEmail: string;
  orderLink: OrdersLink;
  payment: { orderNumber: string; amount: number; reference: string; left: number; isLeftForCourier: boolean };
  isHere: boolean;
  speak?: Speaker;
}) => {
  const { say } = speak;
  const money = moneyIn(currency);
  const about = { amount: money(payment.amount), number: payment.orderNumber, reference: payment.reference };
  const title = say(isHere ? "Your money is here" : "We could not find your money yet");
  const left = payment.left > 0 ? say(payment.isLeftForCourier ? "{amount} is left to pay when your parcel arrives." : "{amount} is left to pay.", { amount: money(payment.left) }) : "";
  const text = isHere
    ? [say("Thank you! We have received {amount} for your order {number}.", about), left].filter(Boolean).join(" ")
    : payment.reference
      ? say("You wrote that you sent {amount} (number {reference}) for your order {number}. We looked, and it has not arrived in our account. Please check the number in your bank or wallet, and send it to us once more on the page of your order.", about)
      : say("You wrote that you sent {amount} for your order {number}. We looked, and it has not arrived in our account. Please check the number in your bank or wallet, and send it to us once more on the page of your order.", about);
  const help = helpLine(supportEmail, speak);

  return {
    subject: speak.subject("{title}: {store} order {number}", { title, store: storeName, number: payment.orderNumber }),
    html: wrapHtml(title, `
      <p>${escapeHtml(text)}</p>
      ${ordersButton(orderLink, speak)}
      ${help ? `<p>${escapeHtml(help)}</p>` : ""}
    `, storeName, speak),
    text: [text, `${say(orderLink.label)}: ${orderLink.url}`, help].filter(Boolean).join("\n\n")
  };
};

export const newOrderAlertEmail = ({
  storeName,
  currency,
  orderUrl,
  order,
  isAmericanShop = false
}: {
  storeName: string;
  currency: string;
  orderUrl: string;
  order: OrderEmailDetails & { customerName: string; customerPhone: string; customerEmail: string };
  /** The shop reads American English. */
  isAmericanShop?: boolean;
}) => {
  const money = moneyIn(currency);
  const speak = speaker("en", undefined, isAmericanShop);
  const say = (text: string) => (isAmericanShop ? inAmerican(text) : text);
  const packer = { wrapped: say(giftForPacker.wrapped), plain: say(giftForPacker.plain) };
  // The SKU is what the person packing the order looks for on the shelf.
  const lines = order.items.map((item) => {
    const line = orderLine(item, speak);
    return { ...line, options: [line.options, item.sku ? `SKU: ${item.sku}` : ""].filter(Boolean).join(", "), total: money(item.total) };
  });
  const totals = orderTotals(order, money, speak);
  const payment = isPaidByCard(order) ? "Paid by card" : (paymentLabels[order.paymentMethod] ?? order.paymentMethod);

  return {
    subject: `New order ${order.orderNumber}: ${money(order.totalAmount)}`,
    html: wrapHtml("You have a new order", `
      <p>Order <strong>${escapeHtml(order.orderNumber)}</strong> has just been placed at ${escapeHtml(storeName)}.</p>
      <p style="margin: 24px 0;"><a href="${escapeHtml(orderUrl)}" style="background: #0f172a; color: #ffffff; padding: 12px 24px; border-radius: 999px; text-decoration: none;">Open this order</a></p>${orderTables(lines, totals, speak)}
      <p><strong>Payment:</strong> ${escapeHtml(payment)}</p>
      <p><strong>Customer:</strong><br>${escapeHtml(order.customerName)}<br><a href="tel:${escapeHtml(order.customerPhone.replace(/[^\d+]/g, ""))}">${escapeHtml(order.customerPhone)}</a><br>${escapeHtml(order.customerEmail)}</p>
      <p><strong>Deliver to:</strong><br>${typed(order.shippingAddress, speak)}</p>
      ${giftHtml(order.gift, packer, speak)}
      ${order.deliveryNote ? `<p><strong>${say("Note for the courier:")}</strong><br>${typed(order.deliveryNote, speak)}</p>` : ""}
      <p>Reply to this email to write to the customer.</p>
    `, "ShopPilot CMS"),
    text: [
      `Order ${order.orderNumber} has just been placed at ${storeName}.`,
      `Open this order: ${orderUrl}`,
      ...orderTablesText(lines, totals),
      `Payment: ${payment}`,
      `Customer:\n${order.customerName}\n${order.customerPhone}\n${order.customerEmail}`,
      `Deliver to:\n${order.shippingAddress}`,
      giftPlainText(order.gift, packer, speak),
      order.deliveryNote ? `${say("Note for the courier:")}\n${order.deliveryNote}` : "",
      "Reply to this email to write to the customer."
    ].filter(Boolean).join("\n\n")
  };
};

/** The code stands alone in its own line and from left to right, so it can be copied and read out. */
const codeBox = (code: string, amount: string) => `<div dir="ltr" style="border: 1px dashed #94a3b8; border-radius: 12px; padding: 16px; margin: 16px 0; text-align: center;"><span style="font-size: 14px; color: #64748b;">${escapeHtml(amount)}</span><br><strong style="font-size: 20px; letter-spacing: 1px; white-space: nowrap;">${escapeHtml(code)}</strong></div>`;

export const giftCardEmail = ({ storeName, currency, supportEmail, card, until, url, speak = speaker() }: {
  storeName: string;
  currency: string;
  supportEmail: string;
  card: { code: string; left: number; message: string; /** Money that they get back, and no present. */ isCredit: boolean };
  /** Its last day in words, or empty. */
  until: string;
  url: string;
  speak?: Speaker;
}) => {
  const { say } = speak;
  const amount = moneyIn(currency)(card.left);
  const title = say(card.isCredit ? "Your credit is ready" : "A gift card for you");
  const lines = [say("Type the code at the checkout. What you do not spend stays on it."), until ? say("You can use it until {date}.", { date: until }) : ""].filter(Boolean).join(" ");
  const intro = say("You have {amount} to spend at {store}.", { amount, store: storeName });
  const help = helpLine(supportEmail, speak);

  return {
    subject: speak.subject(card.isCredit ? "Your credit at {store}" : "A gift card from {store}", { store: storeName }),
    html: wrapHtml(title, `
      ${card.message ? `<p><em>${typed(card.message, speak)}</em></p>` : ""}
      <p>${escapeHtml(intro)}</p>
      ${codeBox(card.code, amount)}
      <p>${escapeHtml(lines)}</p>
      <p style="margin: 24px 0;"><a href="${escapeHtml(url)}" style="background: #0f172a; color: #ffffff; padding: 12px 24px; border-radius: 999px; text-decoration: none;">${speak.html("Open your gift card")}</a></p>
      ${help ? `<p>${escapeHtml(help)}</p>` : ""}
    `, storeName, speak),
    text: [title, card.message, intro, card.code, lines, `${say("Open your gift card")}: ${url}`, help].filter(Boolean).join("\n\n")
  };
};

const returnMessages = {
  approved: { subject: { return: "Your {store} return {number} is accepted", exchange: "Your {store} exchange {number} is accepted" }, title: "Your request is accepted", text: "We have accepted your request. We will contact you about how to send the item back. Please keep it until then." },
  rejected: { subject: { return: "Your {store} return {number} could not be accepted", exchange: "Your {store} exchange {number} could not be accepted" }, title: "We could not accept your request", text: "We have looked at your request and could not accept it." },
  refunded: { subject: { return: "Your {store} return {number} is refunded", exchange: "Your {store} exchange {number} is refunded" }, title: "Your money is on its way", text: "We have sent your refund. It can take a few days to arrive." }
} as const satisfies Record<string, { subject: Record<"return" | "exchange", EmailSentence>; title: EmailSentence; text: EmailSentence }>;

export type EmailedReturnDecision = keyof typeof returnMessages;
export const isEmailedReturnDecision = (status: string): status is EmailedReturnDecision => Object.hasOwn(returnMessages, status);

export const returnDecisionEmail = ({
  storeName,
  currency,
  supportEmail,
  orderLink,
  request,
  decision,
  credits = [],
  speak = speaker()
}: {
  storeName: string;
  currency: string;
  supportEmail: string;
  orderLink: OrdersLink | null;
  request: { requestNumber: string; requestType: string; rejectionReason?: string; refundedAmount: number; items: Array<{ name: string; quantity: number }> };
  decision: EmailedReturnDecision;
  /** Credit instead of money: the codes, and what came on each. */
  credits?: Array<{ code: string; amount: number }>;
  speak?: Speaker;
}) => {
  const { say, html } = speak;
  const money = moneyIn(currency);
  const message = returnMessages[decision];
  const asCredit = decision === "refunded" && credits.length > 0;
  const title = say(asCredit ? "Your credit is ready" : message.title);
  const text = asCredit ? say("We have given you {amount} as credit. Type the code at the checkout. What you do not spend stays on it.", { amount: money(roundMoney(credits.reduce((sum, { amount }) => sum + amount, 0))) }) : say(message.text);
  const kind = request.requestType === "exchange" ? "exchange" : "return";
  const lines = request.items.map((item) => `${itemName(item.name, speak)} × ${item.quantity}`);
  const reason = decision === "rejected" ? request.rejectionReason?.trim() ?? "" : "";
  const amount = decision === "refunded" && !asCredit && request.refundedAmount > 0 ? say("Refund: {amount}", { amount: money(request.refundedAmount) }) : "";
  const help = helpLine(supportEmail, speak);

  return {
    subject: speak.subject(message.subject[kind], { store: storeName, number: request.requestNumber }),
    html: wrapHtml(title, `
      <p>${escapeHtml(text)}</p>
      ${asCredit ? credits.map((credit) => codeBox(credit.code, money(credit.amount))).join("") : ""}
      ${reason ? `<p style="white-space: pre-line;"><strong>${html("Reason")}:</strong> ${typed(reason, speak)}</p>` : ""}
      ${amount ? `<p><strong>${escapeHtml(amount)}</strong></p>` : ""}
      <p style="margin-bottom: 4px;"><strong>${html("Request {number}", { number: escapeHtml(request.requestNumber) })}</strong></p>
      ${plainList(lines, speak)}
      ${orderLink ? ordersButton(orderLink, speak) : ""}
      ${help ? `<p>${escapeHtml(help)}</p>` : ""}
    `, storeName, speak),
    text: [text, asCredit ? credits.map((credit) => `${credit.code}: ${money(credit.amount)}`).join("\n") : "", reason ? `${say("Reason")}: ${reason}` : "", amount, `${say("Request {number}", { number: request.requestNumber })}\n${lines.join("\n")}`, orderLink ? `${say(orderLink.label)}: ${orderLink.url}` : "", help].filter(Boolean).join("\n\n")
  };
};
