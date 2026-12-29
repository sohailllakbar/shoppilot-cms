import { ProductModel } from "../models/product.model.js";
import { StockRequestModel } from "../models/stockRequest.model.js";
import { ApiError } from "../utils/api-error.js";
import { logger } from "../utils/logger.js";
import { describeChoice, groupStockRequests, phoneKey, piecesFor, type StockedProduct } from "../utils/stock-request.js";
import type { CreateStockRequestInput, StockRequestStatus } from "../validations/stockRequest.validation.js";
import { createSystemNotification } from "./notification.service.js";

const productFields = "name slug images isActive stock sizes colors options variants";
const maxShown = 500;

const isDuplicate = (error: unknown) => (error as { code?: number }).code === 11000;

export const createStockRequest = async (input: CreateStockRequestInput) => {
  const product = await ProductModel.findOne({ _id: input.product, isActive: true }).select(productFields).lean<StockedProduct>();
  if (!product) throw new ApiError(404, "This product is no longer available");

  const choice = describeChoice(product, input.variantId, input.choices);
  if (choice === null) throw new ApiError(400, "Please choose again. This option is not available.");
  if (piecesFor(product, input.variantId) > 0) throw new ApiError(409, "Good news: this is available again. You can order it now.");

  const wanted = { product: input.product, variantId: input.variantId, choice };
  const isFirst = !(await StockRequestModel.exists({ ...wanted, status: "waiting" }));
  try {
    await StockRequestModel.create({ ...wanted, productName: product.name, name: input.name, phone: input.phone, phoneKey: phoneKey(input.phone) });
  } catch (error) {
    // Asking twice is not a mistake: the shopper is on the list, which is what they want to hear.
    if (isDuplicate(error)) return;
    throw error;
  }

  // Only for the first person, or a popular dress would fill the owner's notices.
  if (!isFirst) return;
  try {
    await createSystemNotification({
      title: "A customer is waiting for a sold-out item",
      message: `${product.name}${choice ? ` (${choice})` : ""} is sold out, and a customer wants to know when it is back.`,
      category: "stock",
      actionUrl: "/waiting-customers",
      actionLabel: "See who is waiting",
      entityType: "product",
      entityId: String(product._id)
    });
  } catch (error) {
    logger.error("Failed to create stock-request notification", { error: error instanceof Error ? error.message : String(error) });
  }
};

export const listStockRequests = async (status: StockRequestStatus) => {
  // The person who asked first is told first.
  const rows = await StockRequestModel.find({ status }).sort(status === "waiting" ? { createdAt: 1 } : { toldAt: -1 }).limit(maxShown).lean();
  const products = await ProductModel.find({ _id: { $in: [...new Set(rows.map((row) => String(row.product)))] } }).select(productFields).lean<StockedProduct[]>();
  return { groups: groupStockRequests(rows, products) };
};

export const updateStockRequest = async (id: string, status: StockRequestStatus) => {
  try {
    const request = await StockRequestModel.findByIdAndUpdate(id, { status, toldAt: status === "told" ? new Date() : null }, { returnDocument: "after" });
    if (!request) throw new ApiError(404, "This request no longer exists");
  } catch (error) {
    if (isDuplicate(error)) throw new ApiError(409, "This customer has asked again and is already on the list");
    throw error;
  }
};

export const deleteStockRequest = async (id: string) => {
  if (!(await StockRequestModel.findByIdAndDelete(id))) throw new ApiError(404, "This request no longer exists");
};
