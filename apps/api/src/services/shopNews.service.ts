import { SettingsModel } from "../models/settings.model.js";
import { createSystemNotification } from "./notification.service.js";

/** What stands under the bell, and on the phones of the team, about orders and stock. */

const money = async (amount: number) => {
  const settings = await SettingsModel.findOne({}).select("currencySymbol").lean();
  return `${settings?.currencySymbol || "Rs"} ${amount.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
};

export const tellNewOrder = async (order: { _id: unknown; customerName: string; totalAmount: number; items?: Array<{ quantity: number }> }) => {
  const pieces = (order.items ?? []).reduce((sum, { quantity }) => sum + quantity, 0);
  await createSystemNotification({
    title: `New order: ${await money(order.totalAmount)}`,
    message: `${order.customerName}${pieces ? `, ${pieces} ${pieces === 1 ? "piece" : "pieces"}` : ""}.`,
    category: "order",
    type: "success",
    actionUrl: `/orders/${String(order._id)}`,
    actionLabel: "View order",
    entityType: "order",
    entityId: String(order._id)
  });
};

export const tellLowStock = async (name: string, left: number, productId: unknown) => {
  await createSystemNotification({
    title: left > 0 ? `Only ${left} left` : "Sold out",
    message: left > 0 ? `${name} is nearly sold out.` : `${name} is sold out.`,
    category: "stock",
    type: "warning",
    priority: "high",
    actionUrl: `/products/${String(productId)}`,
    actionLabel: "Review stock",
    entityType: "product",
    entityId: String(productId)
  });
};
