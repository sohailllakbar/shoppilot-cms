import type { QueryFilter } from "mongoose";
import { AttributeDefinitionModel, AttributeGroupModel, type AttributeDefinition, type AttributeGroup } from "../models/productAttribute.model.js";
import { ProductModel } from "../models/product.model.js";
import { ApiError } from "../utils/api-error.js";
import { escapeRegex } from "../utils/search.js";
import type {
  CreateAttributeDefinitionInput,
  CreateAttributeGroupInput,
  ListAttributeDefinitionsQuery,
  ListAttributeGroupsQuery,
  UpdateAttributeDefinitionInput,
  UpdateAttributeGroupInput
} from "../validations/productAttribute.validation.js";

type MutationContext = {
  userId: string;
};

const ensureUniqueDefinitionSlug = async (slug?: string, id?: string) => {
  if (!slug) return;
  const existing = await AttributeDefinitionModel.findOne({ slug, ...(id ? { _id: { $ne: id } } : {}) });
  if (existing) throw new ApiError(409, "Attribute slug already exists");
};

const ensureUniqueGroupSlug = async (slug?: string, id?: string) => {
  if (!slug) return;
  const existing = await AttributeGroupModel.findOne({ slug, ...(id ? { _id: { $ne: id } } : {}) });
  if (existing) throw new ApiError(409, "Attribute group slug already exists");
};

const ensureGroupExists = async (groupId?: string | null) => {
  if (!groupId) return;
  const group = await AttributeGroupModel.exists({ _id: groupId });
  if (!group) throw new ApiError(400, "Attribute group does not exist");
};

export const listAttributeGroups = async (query: ListAttributeGroupsQuery) => {
  const filter: QueryFilter<AttributeGroup> = {};
  if (query.search) {
    const pattern = new RegExp(escapeRegex(query.search), "i");
    filter.$or = [{ name: pattern }, { slug: pattern }, { description: pattern }];
  }
  const skip = (query.page - 1) * query.limit;
  const [items, total] = await Promise.all([
    AttributeGroupModel.find(filter).sort({ order: 1, name: 1 }).skip(skip).limit(query.limit),
    AttributeGroupModel.countDocuments(filter)
  ]);
  return { items, pagination: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) } };
};

export const createAttributeGroup = async (input: CreateAttributeGroupInput, context: MutationContext) => {
  await ensureUniqueGroupSlug(input.slug);
  return AttributeGroupModel.create({ ...input, createdBy: context.userId, updatedBy: context.userId });
};

export const updateAttributeGroup = async (id: string, input: UpdateAttributeGroupInput, context: MutationContext) => {
  await ensureUniqueGroupSlug(input.slug, id);
  const group = await AttributeGroupModel.findByIdAndUpdate(id, { ...input, updatedBy: context.userId }, { returnDocument: "after", runValidators: true });
  if (!group) throw new ApiError(404, "Attribute group not found");
  return group;
};

export const disableAttributeGroup = async (id: string, context: MutationContext) => {
  const group = await AttributeGroupModel.findByIdAndUpdate(id, { enabled: false, updatedBy: context.userId }, { returnDocument: "after" });
  if (!group) throw new ApiError(404, "Attribute group not found");
  return group;
};

export const listAttributeDefinitions = async (query: ListAttributeDefinitionsQuery) => {
  const filter: QueryFilter<AttributeDefinition> = {};
  if (query.search) {
    const pattern = new RegExp(escapeRegex(query.search), "i");
    filter.$or = [{ name: pattern }, { slug: pattern }, { description: pattern }];
  }
  if (query.type) filter.type = query.type;
  if (typeof query.enabled === "boolean") filter.enabled = query.enabled;
  if (typeof query.useForVariants === "boolean") filter.useForVariants = query.useForVariants;
  const skip = (query.page - 1) * query.limit;
  const [items, total] = await Promise.all([
    AttributeDefinitionModel.find(filter).populate("group", "name slug").populate("categoryIds", "name slug").sort({ order: 1, name: 1 }).skip(skip).limit(query.limit),
    AttributeDefinitionModel.countDocuments(filter)
  ]);
  return { items, pagination: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) } };
};

export const createAttributeDefinition = async (input: CreateAttributeDefinitionInput, context: MutationContext) => {
  await ensureUniqueDefinitionSlug(input.slug);
  await ensureGroupExists(input.group);
  return AttributeDefinitionModel.create({ ...input, createdBy: context.userId, updatedBy: context.userId });
};

export const updateAttributeDefinition = async (id: string, input: UpdateAttributeDefinitionInput, context: MutationContext) => {
  await ensureUniqueDefinitionSlug(input.slug, id);
  await ensureGroupExists(input.group);
  const definition = await AttributeDefinitionModel.findByIdAndUpdate(id, { ...input, updatedBy: context.userId }, { returnDocument: "after", runValidators: true })
    .populate("group", "name slug")
    .populate("categoryIds", "name slug");
  if (!definition) throw new ApiError(404, "Attribute definition not found");
  return definition;
};

export const disableAttributeDefinition = async (id: string, context: MutationContext) => {
  const usageCount = await ProductModel.countDocuments({ "attributes.definition": id });
  const definition = await AttributeDefinitionModel.findByIdAndUpdate(id, { enabled: false, updatedBy: context.userId }, { returnDocument: "after" });
  if (!definition) throw new ApiError(404, "Attribute definition not found");
  return { definition, usageCount, action: "disabled" };
};
