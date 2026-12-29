import type { QueryFilter, SortOrder } from "mongoose";
import { PageModel, type Page } from "../models/page.model.js";
import { ApiError } from "../utils/api-error.js";
import type {
  CreatePageInput,
  ListPagesQuery,
  UpdatePageInput,
  UpdatePageStatusInput
} from "../validations/page.validation.js";

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const buildPageFilter = (query: ListPagesQuery): QueryFilter<Page> => {
  const filter: QueryFilter<Page> = {};

  if (query.status) {
    filter.status = query.status;
  }

  if (typeof query.isFeatured === "boolean") {
    filter.isFeatured = query.isFeatured;
  }

  if (query.search) {
    const searchPattern = new RegExp(escapeRegex(query.search), "i");

    filter.$or = [
      { title: searchPattern },
      { slug: searchPattern },
      { excerpt: searchPattern },
      { content: searchPattern }
    ];
  }

  return filter;
};

const buildPageSort = (query: ListPagesQuery): Record<string, SortOrder> => {
  const direction: SortOrder = query.sortOrder === "asc" ? 1 : -1;

  if (query.sortBy === "sortOrder") {
    return { sortOrder: direction, createdAt: -1 };
  }

  return { sortOrder: 1, [query.sortBy]: direction };
};

const ensureSlugIsUnique = async (slug: string, pageId?: string) => {
  const existingPage = await PageModel.exists({
    ...(pageId ? { _id: { $ne: pageId } } : {}),
    slug
  });

  if (existingPage) {
    throw new ApiError(409, "Page slug already exists");
  }
};

const getPublishedAtValue = (status: Page["status"], currentPublishedAt?: Date | null) => {
  if (status === "published" && !currentPublishedAt) {
    return new Date();
  }

  return currentPublishedAt ?? null;
};

export const createPage = async (input: CreatePageInput, userId: string) => {
  await ensureSlugIsUnique(input.slug);

  return PageModel.create({
    ...input,
    createdBy: userId,
    updatedBy: userId,
    publishedAt: getPublishedAtValue(input.status)
  });
};

export const listPages = async (query: ListPagesQuery) => {
  const filter = buildPageFilter(query);
  const skip = (query.page - 1) * query.limit;

  const [pages, total] = await Promise.all([
    PageModel.find(filter).sort(buildPageSort(query)).skip(skip).limit(query.limit),
    PageModel.countDocuments(filter)
  ]);

  return {
    pages,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit)
    }
  };
};

export const getPageById = async (id: string) => {
  const page = await PageModel.findById(id);

  if (!page) {
    throw new ApiError(404, "Page not found");
  }

  return page;
};

export const getPageBySlug = async (slug: string) => {
  const page = await PageModel.findOne({ slug, status: "published" });

  if (!page) {
    throw new ApiError(404, "Page not found");
  }

  return page;
};

export const updatePage = async (id: string, input: UpdatePageInput, userId: string) => {
  const page = await PageModel.findById(id);

  if (!page) {
    throw new ApiError(404, "Page not found");
  }

  if (input.slug) {
    await ensureSlugIsUnique(input.slug, id);
  }

  const updatePayload = {
    ...input,
    updatedBy: userId,
    publishedAt: input.status ? getPublishedAtValue(input.status, page.publishedAt) : page.publishedAt
  };

  const updatedPage = await PageModel.findByIdAndUpdate(id, updatePayload, {
    returnDocument: "after",
    runValidators: true
  });

  if (!updatedPage) {
    throw new ApiError(404, "Page not found");
  }

  return updatedPage;
};

export const updatePageStatus = async (id: string, input: UpdatePageStatusInput, userId: string) => {
  const page = await PageModel.findById(id);

  if (!page) {
    throw new ApiError(404, "Page not found");
  }

  const updatedPage = await PageModel.findByIdAndUpdate(
    id,
    {
      status: input.status,
      updatedBy: userId,
      publishedAt: getPublishedAtValue(input.status, page.publishedAt)
    },
    {
      returnDocument: "after",
      runValidators: true
    }
  );

  if (!updatedPage) {
    throw new ApiError(404, "Page not found");
  }

  return updatedPage;
};

export const deletePage = async (id: string) => {
  const page = await PageModel.findByIdAndDelete(id);

  if (!page) {
    throw new ApiError(404, "Page not found");
  }
};
