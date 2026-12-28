import { getApiErrorMessage } from "../lib/api";
import { orderNumber } from "../orders/steps";
import type { Order } from "../orders/types";

/** A few at a time: quicker than one by one, and gentle on the store. */
const atOnce = 3;

/** Does the same thing with many orders. What fails is told and does not stop the others. */
export const saveAll = async (orders: Order[], save: (order: Order) => Promise<unknown>, onSaved: (count: number) => void) => {
  const waiting = [...orders];
  const problems: Array<{ id: string; text: string }> = [];
  let count = 0;
  await Promise.all(Array.from({ length: atOnce }, async () => {
    for (let order = waiting.shift(); order; order = waiting.shift()) {
      try {
        await save(order);
        onSaved((count += 1));
      } catch (cause) {
        problems.push({ id: order._id, text: `${orderNumber(order)}: ${getApiErrorMessage(cause, "please try again")}` });
      }
    }
  }));
  return { count, problems };
};

/** The first few of what went wrong, short enough for a message on the page. */
export const problemText = (problems: Array<{ text: string }>) => `Not saved: ${problems.slice(0, 3).map(({ text }) => text).join(". ")}${problems.length > 3 ? `, and ${problems.length - 3} more` : ""}`;
