import { z } from "zod";
import { stockStatuses } from "../models/inventory.model.js";
import {
  inventoryActionTypes,
  inventoryReferenceTypes,
  inventorySources
} from "../models/inventoryHistory.model.js";
import { booleanQuerySchema, paginationQuerySchema } from "../validators/common.validation.js";

const objectIdRegex = /^[a-f\d]{24}$/i;
const objectIdSchema = (message: string) => z.string().trim().regex(objectIdRegex, message);
const optionalString = z.string().trim().optional();
const optionalReferenceId = z.string().trim().regex(objectIdRegex, "Invalid reference ID").nullable().optional().default(null);

const stockMovementSchema = z.object({
  reason: z.string({ required_error: "Reason is required" }).trim().min(1, "Reason is required"),
  note: optionalString.default(""),
  source: z.enum(inventorySources).optional().default("admin"),
  referenceType: z.enum(inventoryReferenceTypes).optional().default("manual"),
  referenceId: optionalReferenceId
});

/** The simple stock list: every product and size, and one number for each. */
export const listStockShelfSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().optional().default(1),
    limit: z.coerce.number().int().positive().max(100).optional().default(20),
    search: z.string().trim().max(120).optional().default(""),
    show: z.enum(["all", "low", "out"]).optional().default("all")
  })
});

const pieces = z.number({ required_error: "Please write a number", invalid_type_error: "Please write a number" }).int("Please write a whole number").min(0, "The number cannot be below 0").max(1_000_000, "This number is too big");

export const setStockSchema = z.object({
  body: z.object({
    product: objectIdSchema("Please choose a product"),
    variantId: z.string().trim().max(200).optional().default(""),
    /** The number the person saw. Only the difference is added, so no order gets lost. */
    from: pieces,
    to: pieces
  })
});

export const stockChangesSchema = z.object({ params: z.object({ productId: objectIdSchema("Invalid product ID") }) });

export type ListStockShelfQuery = z.infer<typeof listStockShelfSchema>["query"];
export type SetStockInput = z.infer<typeof setStockSchema>["body"];

export const createInventorySchema = z.object({
  body: z
    .object({
      product: objectIdSchema("Valid product id is required"),
      sku: optionalString.default(""),
      variantId: optionalString.default(""),
      quantity: z.number({ required_error: "Quantity is required" }).min(0, "Quantity cannot be negative"),
      reservedQuantity: z.number().min(0, "Reserved quantity cannot be negative").optional().default(0),
      lowStockThreshold: z.number().min(0, "Low stock threshold cannot be negative").optional().default(5),
      warehouseLocation: optionalString.default(""),
      supplierName: optionalString.default(""),
      supplierContact: optionalString.default(""),
      costPrice: z.number().min(0, "Cost price cannot be negative").optional().default(0)
    })
    .refine((body) => body.reservedQuantity <= body.quantity, {
      path: ["reservedQuantity"],
      message: "Reserved quantity cannot be greater than quantity"
    })
});

export const listInventorySchema = z.object({
  query: z.object({
    ...paginationQuerySchema,
    search: z.string().trim().max(120).optional(),
    stockStatus: z.enum(stockStatuses).optional(),
    isActive: booleanQuerySchema,
    lowStock: booleanQuerySchema,
    warehouseLocation: z.string().trim().optional(),
    supplierName: z.string().trim().optional(),
    product: z.string().trim().regex(objectIdRegex, "Invalid product ID").optional(),
    sortBy: z.enum(["createdAt", "updatedAt", "quantity", "reservedQuantity", "lowStockThreshold", "stockStatus"]).optional().default("createdAt"),
    sortOrder: z.enum(["asc", "desc"]).optional().default("desc")
  })
});

export const listLowStockInventorySchema = z.object({
  query: z.object({
    limit: z.coerce.number().int().positive().max(100).default(20),
    warehouseLocation: z.string().trim().optional(),
    supplierName: z.string().trim().optional()
  })
});

export const getInventoryByIdSchema = z.object({
  params: z.object({
    id: objectIdSchema("Invalid inventory ID")
  })
});

export const getInventoryByProductSchema = z.object({
  params: z.object({
    productId: objectIdSchema("Invalid product ID")
  })
});

export const updateInventorySchema = z.object({
  params: z.object({
    id: objectIdSchema("Invalid inventory ID")
  }),
  body: z
    .object({
      sku: optionalString,
      lowStockThreshold: z.number().min(0, "Low stock threshold cannot be negative").optional(),
      warehouseLocation: optionalString,
      supplierName: optionalString,
      supplierContact: optionalString,
      costPrice: z.number().min(0, "Cost price cannot be negative").optional(),
      isActive: z.boolean().optional()
    })
    .refine((body) => Object.keys(body).length > 0, {
      message: "At least one inventory field is required"
    })
});

export const adjustStockSchema = z.object({
  params: z.object({ id: objectIdSchema("Invalid inventory ID") }),
  body: stockMovementSchema.extend({
    quantityChanged: z.number({ required_error: "Quantity changed is required" }).refine((value) => value !== 0, {
      message: "Quantity changed cannot be 0"
    })
  })
});

export const restockInventorySchema = z.object({
  params: z.object({ id: objectIdSchema("Invalid inventory ID") }),
  body: stockMovementSchema.extend({
    quantity: z.number({ required_error: "Quantity is required" }).positive("Quantity must be a positive number")
  })
});

export const reserveInventorySchema = restockInventorySchema;
export const releaseInventorySchema = restockInventorySchema;

export const updateInventoryStatusSchema = z.object({
  params: z.object({ id: objectIdSchema("Invalid inventory ID") }),
  body: z.object({
    stockStatus: z.enum(stockStatuses, {
      required_error: "Stock status is required"
    }),
    note: optionalString.default("")
  })
});

export const inventoryHistoryQuerySchema = z.object({
  params: z.object({ id: objectIdSchema("Invalid inventory ID") }),
  query: z
    .object({
      ...paginationQuerySchema,
      actionType: z.enum(inventoryActionTypes).optional(),
      source: z.enum(inventorySources).optional(),
      dateFrom: z.coerce.date().optional(),
      dateTo: z.coerce.date().optional()
    })
    .refine((query) => !query.dateFrom || !query.dateTo || query.dateFrom <= query.dateTo, {
      path: ["dateTo"],
      message: "Date to must be after date from"
    })
});

export const deleteInventorySchema = z.object({
  params: z.object({ id: objectIdSchema("Invalid inventory ID") }),
  query: z.object({
    force: booleanQuerySchema
  })
});

export type CreateInventoryInput = z.infer<typeof createInventorySchema>["body"];
export type ListInventoryQuery = z.infer<typeof listInventorySchema>["query"];
export type ListLowStockInventoryQuery = z.infer<typeof listLowStockInventorySchema>["query"];
export type UpdateInventoryInput = z.infer<typeof updateInventorySchema>["body"];
export type AdjustStockInput = z.infer<typeof adjustStockSchema>["body"];
export type RestockInventoryInput = z.infer<typeof restockInventorySchema>["body"];
export type UpdateInventoryStatusInput = z.infer<typeof updateInventoryStatusSchema>["body"];
export type InventoryHistoryQuery = z.infer<typeof inventoryHistoryQuerySchema>["query"];
export type DeleteInventoryQuery = z.infer<typeof deleteInventorySchema>["query"];
