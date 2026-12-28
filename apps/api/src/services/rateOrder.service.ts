import { OrderModel } from "../models/order.model.js";
import { ProductModel } from "../models/product.model.js";
import { ReviewModel } from "../models/review.model.js";
import { ApiError } from "../utils/api-error.js";
import { dayMs } from "../utils/day-messages.js";
import { readRateCode } from "../utils/rate-code.js";
import type { RateProductInput } from "../validations/dayMessage.validation.js";
import { createReview } from "./review.service.js";
import { readWhoSaidNo, sayNo } from "./saidNo.service.js";

/** So long a link in an old message still works. */
const openDays = 365;

const findOrder = async (code: string) => {
  const orderId = readRateCode(code);
  const order = orderId ? await OrderModel.findOne({ _id: orderId, status: "delivered", createdAt: { $gte: new Date(Date.now() - openDays * dayMs) } }).select("customerName customerEmail customerPhone person items").lean() : null;
  if (!order) throw new ApiError(404, "This link does not work any more. You can still write a review on the page of the product.");
  return order;
};

/** What somebody bought, so they can say how it is. The link may be passed on, so it shows nothing else about them. */
export const openRating = async (code: string) => {
  const order = await findOrder(code);
  const [products, reviews, saidNo] = await Promise.all([
    ProductModel.find({ _id: { $in: order.items.map(({ product }) => product) }, isActive: true }).select("name slug").lean(),
    ReviewModel.find({ order: order._id }).select("product rating").lean(),
    readWhoSaidNo()
  ]);
  return {
    firstName: order.customerName.trim().split(/\s+/)[0] ?? "",
    items: products.map((product) => ({
      product: String(product._id),
      name: product.name,
      slug: product.slug,
      image: order.items.find((item) => item.product.equals(product._id))?.image ?? "",
      /** The stars they gave, or 0. */
      rating: reviews.find((review) => review.product.equals(product._id))?.rating ?? 0
    })),
    noMessages: saidNo(order)
  };
};

/** Stars for one product of the order, with a few words when they like. The shop looks at it first, as at every review. */
export const rateProduct = async (code: string, { product, rating, comment, customerName }: RateProductInput) => {
  const order = await findOrder(code);
  if (!order.items.some((item) => String(item.product) === product)) throw new ApiError(400, "This product is not in your order");
  const twice = new ApiError(409, "You have told us about this one already. Thank you!");
  if (await ReviewModel.exists({ order: order._id, product })) throw twice;
  try {
    await createReview({ product, rating, comment, title: "", customerName: customerName || (order.customerName.trim().split(/\s+/)[0] ?? "") || "A customer", customerEmail: order.customerEmail ?? "", images: [], status: "pending", isFeatured: false }, { order: order._id });
  } catch (error) {
    // Two taps at the same moment.
    if ((error as { code?: number }).code === 11000) throw twice;
    throw error;
  }
};

export const sayNoToMessages = async (code: string) => sayNo(await findOrder(code));
