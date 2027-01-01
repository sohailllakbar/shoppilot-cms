import type { paymentMethods } from "../models/order.model.js";

type PaymentMethod = (typeof paymentMethods)[number];
type PaymentSettings = { cashOnDeliveryEnabled?: boolean | null; bankTransferEnabled?: boolean | null; bankTransferDetails?: string | null } | null;

/**
 * The ways a customer can really pay. Bank transfer needs account details to send money to. "card" is
 * not in here: it depends on the account at a payment company (takesCards in paymentAccount.service.ts). The
 * storefront's paymentOptions (lib/storefront.ts) follows the same rule.
 */
export const availablePaymentMethods = (settings: PaymentSettings): PaymentMethod[] => [
  ...(settings?.cashOnDeliveryEnabled !== false ? (["cash_on_delivery"] as const) : []),
  ...(settings?.bankTransferEnabled === true && settings.bankTransferDetails?.trim() ? (["bank_transfer"] as const) : [])
];
