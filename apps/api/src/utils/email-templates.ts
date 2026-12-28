import { env } from "../config/env.js";
import { discountLinesOf, type DiscountLine } from "./discountLines.js";
import { roundMoney } from "./money.js";

const escapeHtml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const wrapHtml = (title: string, bodyHtml: string, sender = "ShopPilot CMS") => `
<div style="font-family: -apple-system, Segoe UI, Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; color: #1b1912;">
  <h1 style="font-size: 20px; margin: 0 0 16px;">${escapeHtml(title)}</h1>
  ${bodyHtml}
  <p style="margin-top: 32px; font-size: 12px; color: #8b8574;">Sent by ${escapeHtml(sender)}.</p>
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

export const customerPasswordResetEmail = ({ storeName, url, minutes }: { storeName: string; url: string; minutes: number }) => ({
  subject: `Reset your ${storeName} password`,
  html: wrapHtml("Reset your password", `
      <p>Someone asked to reset the password for your ${escapeHtml(storeName)} account.</p>
      <p style="margin: 24px 0;"><a href="${escapeHtml(url)}" style="background: #0f172a; color: #ffffff; padding: 12px 24px; border-radius: 999px; text-decoration: none;">Choose a new password</a></p>
      <p>This link works once and expires in ${minutes} minutes. If you did not ask for it, you can ignore this email.</p>
    `, storeName),
  text: `Someone asked to reset the password for your ${storeName} account.\n\nChoose a new password: ${url}\n\nThis link works once and expires in ${minutes} minutes. If you did not ask for it, you can ignore this email.`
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
  /** What was paid in advance. */
  paidSoFar?: number | null;
  paymentMethod: string;
  shippingAddress: string;
  deliveryNote?: string | null;
  gift?: { isWrapped?: boolean | null; message?: string | null } | null;
  tracking?: { courier?: string | null; number?: string | null; url?: string | null } | null;
};

const orderLine = (item: OrderEmailDetails["items"][number]) => ({
  title: `${item.name} × ${item.quantity}`,
  options: (item.selectedOptions ?? []).map((option) => `${option.optionLabel.replace(/^(select|choose)\s+/i, "")}: ${option.valueLabel}`).join(", ")
});

const paymentLabels: Record<string, string> = { cash_on_delivery: "Cash on delivery", bank_transfer: "Bank transfer", card: "Card", cash: "Cash" };

/** For the shopper, or for the person who packs it. */
const giftHtml = (gift: OrderEmailDetails["gift"], intro: { wrapped: string; plain: string }) =>
  gift ? `<div style="border: 1px solid #cbd5e1; padding: 16px; margin: 16px 0;"><strong>${gift.isWrapped ? intro.wrapped : intro.plain}</strong>${gift.message ? `<br><br>On the card:<br><em>${escapeHtml(gift.message).replace(/\n/g, "<br>")}</em>` : ""}</div>` : "";
const giftPlainText = (gift: OrderEmailDetails["gift"], intro: { wrapped: string; plain: string }) => (gift ? `${gift.isWrapped ? intro.wrapped : intro.plain}${gift.message ? `\nOn the card:\n${gift.message}` : ""}` : "");
const giftForShopper = { wrapped: "It is a gift, and we wrap it.", plain: "It is a gift." };
const giftForPacker = { wrapped: "This is a gift. Please wrap it, and leave the prices out of the parcel.", plain: "This is a gift. Please leave the prices out of the parcel." };

const moneyIn = (currency: string) => (value: number) => `${currency} ${new Intl.NumberFormat("en-PK", { minimumFractionDigits: Number.isInteger(value) ? 0 : 2, maximumFractionDigits: 2 }).format(value)}`;

const orderTotals = (order: OrderEmailDetails, money: (value: number) => string): Array<[string, string]> => [
  ["Subtotal", money(order.subtotal)],
  ...discountLinesOf(order).map(({ label, amount }): [string, string] => [label, `-${money(amount)}`]),
  ["Delivery", order.deliveryFee > 0 ? money(order.deliveryFee) : "Free"],
  ...(order.taxLines ?? []).filter((line) => !line.included).map((line): [string, string] => [line.label, money(line.amount)]),
  ["Total", money(order.totalAmount)],
  ...(order.taxLines ?? []).filter((line) => line.included).map((line): [string, string] => [`Includes ${line.label}`, money(line.amount)])
];

const tableRow = (left: string, right: string, style = "") =>
  `<tr><td style="padding: 8px 12px 8px 0; vertical-align: top; ${style}">${left}</td><td style="padding: 8px 0; text-align: right; vertical-align: top; white-space: nowrap; ${style}">${right}</td></tr>`;

const orderTables = (lines: Array<{ title: string; options: string; total: string }>, totals: Array<[string, string]>) => `
      <table role="presentation" style="width: 100%; border-collapse: collapse; font-size: 14px; border-top: 1px solid #e2e8f0;">
        ${lines.map((line) => tableRow(`${escapeHtml(line.title)}${line.options ? `<br><span style="color: #64748b;">${escapeHtml(line.options)}</span>` : ""}`, escapeHtml(line.total))).join("")}
      </table>
      <table role="presentation" style="width: 100%; border-collapse: collapse; font-size: 14px; border-top: 1px solid #e2e8f0;">
        ${totals.map(([label, value]) => tableRow(escapeHtml(label), escapeHtml(value), label === "Total" ? "font-weight: 700; font-size: 16px;" : "")).join("")}
      </table>`;

const orderTablesText = (lines: Array<{ title: string; options: string; total: string }>, totals: Array<[string, string]>) => [
  lines.map((line) => `${line.title}${line.options ? ` (${line.options})` : ""} - ${line.total}`).join("\n"),
  totals.map(([label, value]) => `${label}: ${value}`).join("\n")
];

type OrdersLink = { label: string; url: string };

const ordersButton = ({ label, url }: OrdersLink) =>
  `<p style="margin: 24px 0;"><a href="${escapeHtml(url)}" style="background: #0f172a; color: #ffffff; padding: 12px 24px; border-radius: 999px; text-decoration: none;">${escapeHtml(label)}</a></p>`;

export const orderConfirmationEmail = ({
  storeName,
  currency,
  supportEmail,
  ordersLink,
  bankDetails,
  order
}: {
  storeName: string;
  currency: string;
  supportEmail: string;
  ordersLink: OrdersLink;
  /** Where to send the money. Only used for bank-transfer orders. */
  bankDetails: string;
  order: OrderEmailDetails;
}) => {
  const money = moneyIn(currency);
  const lines = order.items.map((item) => ({ ...orderLine(item), total: money(item.total) }));
  const totals = orderTotals(order, money);
  const payment = paymentLabels[order.paymentMethod] ?? order.paymentMethod;
  const transfer = order.paymentMethod === "bank_transfer" && bankDetails ? { intro: `Please send ${money(order.totalAmount)} to:`, note: `Write ${order.orderNumber} as the payment note, so we know it is yours. When you have sent it, open your order with the button below and write the number of the transfer there. Then we can look for it at once.` } : null;
  const help = supportEmail ? `Questions? Reply to this email or write to ${supportEmail}.` : "";

  return {
    subject: `Your ${storeName} order ${order.orderNumber}`,
    html: wrapHtml("Thank you for your order", `
      <p>We have received your order <strong>${escapeHtml(order.orderNumber)}</strong>.</p>${orderTables(lines, totals)}
      <p><strong>Payment:</strong> ${escapeHtml(payment)}</p>
      ${transfer ? `<div style="background: #fffbeb; border: 1px solid #fcd34d; padding: 16px; margin: 16px 0;"><strong>${escapeHtml(transfer.intro)}</strong><br>${escapeHtml(bankDetails).replace(/\r?\n/g, "<br>")}<br><br>${escapeHtml(transfer.note)}</div>` : ""}
      <p><strong>Deliver to:</strong><br>${escapeHtml(order.shippingAddress).replace(/\r?\n/g, "<br>")}</p>
      ${giftHtml(order.gift, giftForShopper)}
      ${order.deliveryNote ? `<p><strong>Note for the courier:</strong><br>${escapeHtml(order.deliveryNote).replace(/\r?\n/g, "<br>")}</p>` : ""}
      ${ordersButton(ordersLink)}
      ${help ? `<p>${escapeHtml(help)}</p>` : ""}
    `, storeName),
    text: [
      `Thank you for your order. We have received your order ${order.orderNumber}.`,
      ...orderTablesText(lines, totals),
      `Payment: ${payment}`,
      transfer ? `${transfer.intro}\n${bankDetails}\n\n${transfer.note}` : "",
      `Deliver to:\n${order.shippingAddress}`,
      giftPlainText(order.gift, giftForShopper),
      order.deliveryNote ? `Note for the courier:\n${order.deliveryNote}` : "",
      `${ordersLink.label}: ${ordersLink.url}`,
      help
    ].filter(Boolean).join("\n\n")
  };
};

const statusMessages = {
  confirmed: { subject: "is confirmed", title: "Your order is confirmed", text: "Good news: we have confirmed your order and will prepare it for delivery." },
  shipped: { subject: "is on its way", title: "Your order is on its way", text: "Your order has been handed over for delivery." },
  delivered: { subject: "was delivered", title: "Your order was delivered", text: "Your order is marked as delivered. We hope you love it." },
  cancelled: { subject: "was cancelled", title: "Your order was cancelled", text: "Your order has been cancelled and will not be delivered. If you did not expect this, or you have already paid, please contact us." }
};

/** For a parcel nobody took. It may have been a mistake of the courier, so the door stays open. */
const cameBackMessage = { subject: "came back to us", title: "Your parcel came back to us", text: "We could not hand over your order, and the parcel came back to us. If you still want it, or if something was wrong, please write to us." };

export const isEmailedStatus = (status: string): status is keyof typeof statusMessages => Object.hasOwn(statusMessages, status);

export const orderStatusEmail = ({
  storeName,
  currency,
  supportEmail,
  ordersLink,
  order,
  status,
  hasComeBack = false
}: {
  storeName: string;
  currency: string;
  supportEmail: string;
  ordersLink: OrdersLink;
  order: OrderEmailDetails;
  status: keyof typeof statusMessages;
  hasComeBack?: boolean;
}) => {
  const message = hasComeBack ? cameBackMessage : statusMessages[status];
  const lines = order.items.map(orderLine).map((line) => `${line.title}${line.options ? ` (${line.options})` : ""}`);
  // The courier collects cash at the door, so the amount is worth repeating before it arrives.
  const cash = status === "shipped" && order.paymentMethod === "cash_on_delivery" ? `Please keep ${moneyIn(currency)(roundMoney(order.totalAmount - (order.paidSoFar ?? 0)))} ready for cash on delivery.` : "";
  const parcel = status === "shipped" ? order.tracking : null;
  const parcelLines = [parcel?.courier ? `Courier: ${parcel.courier}` : "", parcel?.number ? `Tracking number: ${parcel.number}` : ""].filter(Boolean);
  const help = supportEmail ? `Questions? Reply to this email or write to ${supportEmail}.` : "";

  return {
    subject: `Your ${storeName} order ${order.orderNumber} ${message.subject}`,
    html: wrapHtml(message.title, `
      <p>${message.text}</p>
      ${cash ? `<p><strong>${escapeHtml(cash)}</strong></p>` : ""}
      ${parcelLines.length || parcel?.url ? `<p>${[...parcelLines.map(escapeHtml), ...(parcel?.url ? [`<a href="${escapeHtml(parcel.url)}">Follow the parcel</a>`] : [])].join("<br>")}</p>` : ""}
      <p style="margin-bottom: 4px;"><strong>Order ${escapeHtml(order.orderNumber)}</strong></p>
      <ul style="margin: 0; padding-left: 20px; font-size: 14px; line-height: 1.7;">${lines.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}</ul>
      ${ordersButton(ordersLink)}
      ${help ? `<p>${escapeHtml(help)}</p>` : ""}
    `, storeName),
    text: [message.text, cash, [...parcelLines, parcel?.url ? `Follow the parcel: ${parcel.url}` : ""].filter(Boolean).join("\n"), `Order ${order.orderNumber}\n${lines.join("\n")}`, `${ordersLink.label}: ${ordersLink.url}`, help].filter(Boolean).join("\n\n")
  };
};

/** The shop has looked for the money a customer wrote about. */
export const paymentAnswerEmail = ({ storeName, currency, supportEmail, orderLink, payment, isHere }: {
  storeName: string;
  currency: string;
  supportEmail: string;
  orderLink: OrdersLink;
  payment: { orderNumber: string; amount: number; reference: string; left: number; isLeftForCourier: boolean };
  isHere: boolean;
}) => {
  const money = moneyIn(currency);
  const number = payment.reference ? ` (number ${payment.reference})` : "";
  const title = isHere ? "Your money is here" : "We could not find your money yet";
  const text = isHere
    ? `Thank you! We have received ${money(payment.amount)} for your order ${payment.orderNumber}.${payment.left > 0 ? ` ${money(payment.left)} is left to pay${payment.isLeftForCourier ? " when your parcel arrives" : ""}.` : ""}`
    : `You wrote that you sent ${money(payment.amount)}${number} for your order ${payment.orderNumber}. We looked, and it has not arrived in our account. Please check the number in your bank or wallet, and send it to us once more on the page of your order.`;
  const help = supportEmail ? `Questions? Reply to this email or write to ${supportEmail}.` : "";

  return {
    subject: `${title}: ${storeName} order ${payment.orderNumber}`,
    html: wrapHtml(title, `
      <p>${escapeHtml(text)}</p>
      ${ordersButton(orderLink)}
      ${help ? `<p>${escapeHtml(help)}</p>` : ""}
    `, storeName),
    text: [text, `${orderLink.label}: ${orderLink.url}`, help].filter(Boolean).join("\n\n")
  };
};

export const newOrderAlertEmail = ({
  storeName,
  currency,
  orderUrl,
  order
}: {
  storeName: string;
  currency: string;
  orderUrl: string;
  order: OrderEmailDetails & { customerName: string; customerPhone: string; customerEmail: string };
}) => {
  const money = moneyIn(currency);
  // The SKU is what the person packing the order looks for on the shelf.
  const lines = order.items.map((item) => {
    const line = orderLine(item);
    return { ...line, options: [line.options, item.sku ? `SKU: ${item.sku}` : ""].filter(Boolean).join(", "), total: money(item.total) };
  });
  const totals = orderTotals(order, money);
  const payment = paymentLabels[order.paymentMethod] ?? order.paymentMethod;

  return {
    subject: `New order ${order.orderNumber}: ${money(order.totalAmount)}`,
    html: wrapHtml("You have a new order", `
      <p>Order <strong>${escapeHtml(order.orderNumber)}</strong> has just been placed at ${escapeHtml(storeName)}.</p>
      <p style="margin: 24px 0;"><a href="${escapeHtml(orderUrl)}" style="background: #0f172a; color: #ffffff; padding: 12px 24px; border-radius: 999px; text-decoration: none;">Open this order</a></p>${orderTables(lines, totals)}
      <p><strong>Payment:</strong> ${escapeHtml(payment)}</p>
      <p><strong>Customer:</strong><br>${escapeHtml(order.customerName)}<br><a href="tel:${escapeHtml(order.customerPhone.replace(/[^\d+]/g, ""))}">${escapeHtml(order.customerPhone)}</a><br>${escapeHtml(order.customerEmail)}</p>
      <p><strong>Deliver to:</strong><br>${escapeHtml(order.shippingAddress).replace(/\r?\n/g, "<br>")}</p>
      ${giftHtml(order.gift, giftForPacker)}
      ${order.deliveryNote ? `<p><strong>Note for the courier:</strong><br>${escapeHtml(order.deliveryNote).replace(/\r?\n/g, "<br>")}</p>` : ""}
      <p>Reply to this email to write to the customer.</p>
    `, "ShopPilot CMS"),
    text: [
      `Order ${order.orderNumber} has just been placed at ${storeName}.`,
      `Open this order: ${orderUrl}`,
      ...orderTablesText(lines, totals),
      `Payment: ${payment}`,
      `Customer:\n${order.customerName}\n${order.customerPhone}\n${order.customerEmail}`,
      `Deliver to:\n${order.shippingAddress}`,
      giftPlainText(order.gift, giftForPacker),
      order.deliveryNote ? `Note for the courier:\n${order.deliveryNote}` : "",
      "Reply to this email to write to the customer."
    ].filter(Boolean).join("\n\n")
  };
};

const returnMessages = {
  approved: { subject: "is accepted", title: "Your request is accepted", text: "We have accepted your request. We will contact you about how to send the item back. Please keep it until then." },
  rejected: { subject: "could not be accepted", title: "We could not accept your request", text: "We have looked at your request and could not accept it." },
  refunded: { subject: "is refunded", title: "Your money is on its way", text: "We have sent your refund. It can take a few days to arrive." }
};

export type EmailedReturnDecision = keyof typeof returnMessages;
export const isEmailedReturnDecision = (status: string): status is EmailedReturnDecision => Object.hasOwn(returnMessages, status);

export const returnDecisionEmail = ({
  storeName,
  currency,
  supportEmail,
  orderLink,
  request,
  decision
}: {
  storeName: string;
  currency: string;
  supportEmail: string;
  orderLink: OrdersLink | null;
  request: { requestNumber: string; requestType: string; rejectionReason?: string; refundedAmount: number; items: Array<{ name: string; quantity: number }> };
  decision: EmailedReturnDecision;
}) => {
  const message = returnMessages[decision];
  const kind = request.requestType === "exchange" ? "exchange" : "return";
  const lines = request.items.map((item) => `${item.name} × ${item.quantity}`);
  const reason = decision === "rejected" ? request.rejectionReason?.trim() ?? "" : "";
  const amount = decision === "refunded" && request.refundedAmount > 0 ? `Refund: ${moneyIn(currency)(request.refundedAmount)}` : "";
  const help = supportEmail ? `Questions? Reply to this email or write to ${supportEmail}.` : "";

  return {
    subject: `Your ${storeName} ${kind} ${request.requestNumber} ${message.subject}`,
    html: wrapHtml(message.title, `
      <p>${message.text}</p>
      ${reason ? `<p style="white-space: pre-line;"><strong>Reason:</strong> ${escapeHtml(reason)}</p>` : ""}
      ${amount ? `<p><strong>${escapeHtml(amount)}</strong></p>` : ""}
      <p style="margin-bottom: 4px;"><strong>Request ${escapeHtml(request.requestNumber)}</strong></p>
      <ul style="margin: 0; padding-left: 20px; font-size: 14px; line-height: 1.7;">${lines.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}</ul>
      ${orderLink ? ordersButton(orderLink) : ""}
      ${help ? `<p>${escapeHtml(help)}</p>` : ""}
    `, storeName),
    text: [message.text, reason ? `Reason: ${reason}` : "", amount, `Request ${request.requestNumber}\n${lines.join("\n")}`, orderLink ? `${orderLink.label}: ${orderLink.url}` : "", help].filter(Boolean).join("\n\n")
  };
};
