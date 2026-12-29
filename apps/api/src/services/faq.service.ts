import { randomUUID } from "node:crypto";
import type { QueryFilter, SortOrder } from "mongoose";
import { FAQModel, type FAQ } from "../models/faq.model.js";
import { ApiError } from "../utils/api-error.js";
import { escapeRegex } from "../utils/search.js";
import type {
  CreateFAQInput,
  ListActiveFAQsQuery,
  ListFAQsQuery,
  UpdateFAQInput,
  UpdateFAQStatusInput
} from "../validations/faq.validation.js";

const createSlug = (value: string) => {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
};

const buildFAQFilter = (query: ListFAQsQuery): QueryFilter<FAQ> => {
  const filter: QueryFilter<FAQ> = {};

  if (query.category) {
    filter.category = query.category;
  }

  if (typeof query.isActive === "boolean") {
    filter.isActive = query.isActive;
  }

  if (typeof query.isFeatured === "boolean") {
    filter.isFeatured = query.isFeatured;
  }

  if (query.search) {
    const searchPattern = new RegExp(escapeRegex(query.search), "i");

    filter.$or = [
      { question: searchPattern },
      { answer: searchPattern },
      { category: searchPattern },
      { tags: searchPattern }
    ];
  }

  return filter;
};

const buildFAQSort = (query: ListFAQsQuery): Record<string, SortOrder> => {
  const direction: SortOrder = query.sortOrder === "asc" ? 1 : -1;

  if (query.sortBy === "sortOrder") {
    return { sortOrder: direction, createdAt: -1 };
  }

  return { sortOrder: 1, [query.sortBy]: direction };
};

const ensureSlugIsUnique = async (slug: string, faqId?: string) => {
  const existingFAQ = await FAQModel.exists({
    ...(faqId ? { _id: { $ne: faqId } } : {}),
    slug
  });

  if (existingFAQ) {
    throw new ApiError(409, "FAQ slug already exists");
  }
};

const resolveSlug = async (question: string, slug?: string, faqId?: string) => {
  const wanted = createSlug(slug ?? question);

  if (slug && wanted) {
    await ensureSlugIsUnique(wanted, faqId);
    return wanted;
  }

  // Nobody sees this address, so a question in Urdu, or two that begin alike, must not stop the owner.
  const isFree = wanted && !(await FAQModel.exists({ ...(faqId ? { _id: { $ne: faqId } } : {}), slug: wanted }));
  return isFree ? wanted : `${wanted || "question"}-${randomUUID().slice(0, 8)}`;
};

export const createFAQ = async (input: CreateFAQInput, userId: string) => {
  const slug = await resolveSlug(input.question, input.slug);

  return FAQModel.create({
    ...input,
    slug,
    createdBy: userId,
    updatedBy: userId
  });
};

export const listFAQs = async (query: ListFAQsQuery) => {
  const filter = buildFAQFilter(query);
  const skip = (query.page - 1) * query.limit;

  const [faqs, total] = await Promise.all([
    FAQModel.find(filter).sort(buildFAQSort(query)).skip(skip).limit(query.limit),
    FAQModel.countDocuments(filter)
  ]);

  return {
    faqs,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit)
    }
  };
};

export const listActiveFAQs = async (query: ListActiveFAQsQuery) => {
  const filter: QueryFilter<FAQ> = {
    isActive: true
  };

  if (query.category) {
    filter.category = query.category;
  }

  if (typeof query.isFeatured === "boolean") {
    filter.isFeatured = query.isFeatured;
  }

  const faqs = await FAQModel.find(filter).sort({ sortOrder: 1, createdAt: -1 }).limit(query.limit);

  return { faqs };
};

export const getFAQById = async (id: string) => {
  const faq = await FAQModel.findById(id);

  if (!faq) {
    throw new ApiError(404, "FAQ not found");
  }

  return faq;
};

export const updateFAQ = async (id: string, input: UpdateFAQInput, userId: string) => {
  const faq = await FAQModel.findById(id);

  if (!faq) {
    throw new ApiError(404, "FAQ not found");
  }

  const updatePayload = {
    ...input,
    updatedBy: userId
  };

  if (input.slug || input.question) {
    updatePayload.slug = await resolveSlug(input.question ?? faq.question, input.slug, id);
  }

  const updatedFAQ = await FAQModel.findByIdAndUpdate(id, updatePayload, {
    returnDocument: "after",
    runValidators: true
  });

  if (!updatedFAQ) {
    throw new ApiError(404, "FAQ not found");
  }

  return updatedFAQ;
};

export const updateFAQStatus = async (id: string, input: UpdateFAQStatusInput, userId: string) => {
  const faq = await FAQModel.findByIdAndUpdate(
    id,
    {
      isActive: input.isActive,
      updatedBy: userId
    },
    {
      returnDocument: "after",
      runValidators: true
    }
  );

  if (!faq) {
    throw new ApiError(404, "FAQ not found");
  }

  return faq;
};

export const deleteFAQ = async (id: string) => {
  const faq = await FAQModel.findByIdAndDelete(id);

  if (!faq) {
    throw new ApiError(404, "FAQ not found");
  }
};
