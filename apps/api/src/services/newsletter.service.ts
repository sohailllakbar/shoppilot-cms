import type { QueryFilter, SortOrder } from "mongoose";
import { NewsletterSubscriberModel, type NewsletterSubscriber } from "../models/newsletter.model.js";
import { ApiError } from "../utils/api-error.js";
import type {
  ListActiveSubscribersQuery,
  ListSubscribersQuery,
  SubscribeNewsletterInput,
  UnsubscribeNewsletterInput,
  UpdateSubscriberInput,
  UpdateSubscriberStatusInput
} from "../validations/newsletter.validation.js";

type RequestMetadata = {
  ipAddress?: string;
  userAgent?: string;
};

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const buildSubscriberSearchFilter = (search?: string) => {
  if (!search) {
    return {};
  }

  const searchPattern = new RegExp(escapeRegex(search), "i");

  return {
    $or: [
      { email: searchPattern },
      { name: searchPattern },
      { phone: searchPattern },
      { source: searchPattern },
      { status: searchPattern },
      { interests: searchPattern },
      { tags: searchPattern }
    ]
  };
};

const buildSubscriberFilter = (query: ListSubscribersQuery): QueryFilter<NewsletterSubscriber> => {
  const filter: QueryFilter<NewsletterSubscriber> = {
    ...buildSubscriberSearchFilter(query.search)
  };

  if (query.status) {
    filter.status = query.status;
  }

  if (query.source) {
    filter.source = query.source;
  }

  if (typeof query.acceptsMarketing === "boolean") {
    filter.acceptsMarketing = query.acceptsMarketing;
  }

  return filter;
};

const buildSubscriberSort = (query: ListSubscribersQuery): Record<string, SortOrder> => {
  return {
    [query.sortBy]: query.sortOrder === "asc" ? 1 : -1
  };
};

export const subscribeNewsletter = async (input: SubscribeNewsletterInput, metadata: RequestMetadata) => {
  const existingSubscriber = await NewsletterSubscriberModel.findOne({ email: input.email });

  if (!existingSubscriber) {
    return NewsletterSubscriberModel.create({
      ...input,
      status: "subscribed",
      subscribedAt: new Date(),
      unsubscribedAt: null,
      unsubscribeReason: "",
      ipAddress: metadata.ipAddress ?? "",
      userAgent: metadata.userAgent ?? ""
    });
  }

  if (existingSubscriber.status === "subscribed") {
    throw new ApiError(409, "Email is already subscribed");
  }

  if (existingSubscriber.status === "blocked") {
    throw new ApiError(403, "This email cannot be subscribed");
  }

  existingSubscriber.set({
    name: input.name || existingSubscriber.name,
    phone: input.phone || existingSubscriber.phone,
    source: input.source,
    interests: input.interests.length ? input.interests : existingSubscriber.interests,
    tags: input.tags.length ? input.tags : existingSubscriber.tags,
    acceptsMarketing: input.acceptsMarketing,
    status: "subscribed",
    subscribedAt: new Date(),
    unsubscribedAt: null,
    unsubscribeReason: "",
    ipAddress: metadata.ipAddress ?? existingSubscriber.ipAddress,
    userAgent: metadata.userAgent ?? existingSubscriber.userAgent
  });

  await existingSubscriber.save();

  return existingSubscriber;
};

export const listSubscribers = async (query: ListSubscribersQuery) => {
  const filter = buildSubscriberFilter(query);
  const skip = (query.page - 1) * query.limit;

  const [subscribers, total, subscribed, unsubscribed, blocked] = await Promise.all([
    NewsletterSubscriberModel.find(filter).sort(buildSubscriberSort(query)).skip(skip).limit(query.limit),
    NewsletterSubscriberModel.countDocuments(filter),
    ...(["subscribed", "unsubscribed", "blocked"] as const).map((status) => NewsletterSubscriberModel.countDocuments({ status }))
  ]);

  return {
    subscribers,
    counts: { subscribed, unsubscribed, blocked },
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit)
    }
  };
};

export const listActiveSubscribers = async (query: ListActiveSubscribersQuery) => {
  const filter: QueryFilter<NewsletterSubscriber> = {
    status: "subscribed",
    acceptsMarketing: true,
    ...buildSubscriberSearchFilter(query.search)
  };

  if (query.source) {
    filter.source = query.source;
  }

  const subscribers = await NewsletterSubscriberModel.find(filter).select("email name phone subscribedAt createdAt").sort({ createdAt: -1 }).limit(query.limit).lean();

  return { subscribers };
};

export const getSubscriberById = async (id: string) => {
  const subscriber = await NewsletterSubscriberModel.findById(id);

  if (!subscriber) {
    throw new ApiError(404, "Subscriber not found");
  }

  return subscriber;
};

export const updateSubscriber = async (id: string, input: UpdateSubscriberInput, userId: string) => {
  const subscriber = await NewsletterSubscriberModel.findByIdAndUpdate(
    id,
    {
      ...input,
      updatedBy: userId
    },
    {
      returnDocument: "after",
      runValidators: true
    }
  );

  if (!subscriber) {
    throw new ApiError(404, "Subscriber not found");
  }

  return subscriber;
};

export const updateSubscriberStatus = async (
  id: string,
  input: UpdateSubscriberStatusInput,
  userId: string
) => {
  const updatePayload: {
    status: UpdateSubscriberStatusInput["status"];
    updatedBy: string;
    acceptsMarketing?: boolean;
    subscribedAt?: Date;
    unsubscribedAt?: Date | null;
    unsubscribeReason?: string;
  } = {
    status: input.status,
    updatedBy: userId
  };

  if (input.status === "unsubscribed") {
    updatePayload.acceptsMarketing = false;
    updatePayload.unsubscribedAt = new Date();
    updatePayload.unsubscribeReason = input.unsubscribeReason ?? "";
  }

  if (input.status === "subscribed") {
    updatePayload.acceptsMarketing = input.acceptsMarketing ?? true;
    updatePayload.subscribedAt = new Date();
    updatePayload.unsubscribedAt = null;
    updatePayload.unsubscribeReason = "";
  }

  if (input.status === "blocked" && typeof input.acceptsMarketing === "boolean") {
    updatePayload.acceptsMarketing = input.acceptsMarketing;
  }

  const subscriber = await NewsletterSubscriberModel.findByIdAndUpdate(id, updatePayload, {
    returnDocument: "after",
    runValidators: true
  });

  if (!subscriber) {
    throw new ApiError(404, "Subscriber not found");
  }

  return subscriber;
};

export const unsubscribeNewsletter = async (input: UnsubscribeNewsletterInput) => {
  const subscriber = await NewsletterSubscriberModel.findOne({ email: input.email });

  if (!subscriber || subscriber.status === "blocked") {
    throw new ApiError(404, "Subscriber not found");
  }

  if (subscriber.status === "unsubscribed") {
    throw new ApiError(409, "Email is already unsubscribed");
  }

  subscriber.set({
    status: "unsubscribed",
    acceptsMarketing: false,
    unsubscribedAt: new Date(),
    unsubscribeReason: input.unsubscribeReason
  });

  await subscriber.save();
};

export const deleteSubscriber = async (id: string) => {
  const subscriber = await NewsletterSubscriberModel.findByIdAndDelete(id);

  if (!subscriber) {
    throw new ApiError(404, "Subscriber not found");
  }
};
