import { OrderModel } from "../models/order.model.js";
import { learnLink, makeLink } from "../utils/courier-link.js";

const newestParcels = 300;

/**
 * The couriers this shop has used, the last one first. `link` is what their links look like, learned from the
 * newest parcel that has one: the owner pastes a link once, and never fills in a setting for it.
 */
export const listCouriers = async () => {
  const orders = await OrderModel.find({ "tracking.courier": { $gt: "" } }).sort({ updatedAt: -1 }).limit(newestParcels).select("tracking").lean();
  const couriers = new Map<string, { name: string; link: string }>();
  for (const { tracking } of orders) {
    const name = tracking?.courier?.trim() ?? "";
    const known = couriers.get(name.toLowerCase()) ?? { name, link: "" };
    if (!known.link) known.link = learnLink(tracking?.url ?? "", tracking?.number ?? "");
    couriers.set(name.toLowerCase(), known);
  }
  return [...couriers.values()];
};

type Tracking = { courier: string; number: string; url: string };

/** The same tracking with a link to follow the parcel, when this shop knows how the courier's links look. */
export const withLink = async (tracking: Tracking): Promise<Tracking> => {
  if (tracking.url || !tracking.courier || !tracking.number) return tracking;
  const courier = (await listCouriers()).find(({ name }) => name.toLowerCase() === tracking.courier.toLowerCase());
  return { ...tracking, url: makeLink(courier?.link ?? "", tracking.number) };
};
