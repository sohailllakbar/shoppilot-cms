export type SubscriberStatus = "subscribed" | "unsubscribed" | "blocked";

export type SubscriberSource = "website_footer" | "popup" | "checkout" | "account" | "admin" | "other";

export type NewsletterSubscriber = {
  _id: string;
  email: string;
  name: string;
  phone: string;
  status: SubscriberStatus;
  source: SubscriberSource;
  subscribedAt: string | null;
  unsubscribedAt: string | null;
  unsubscribeReason: string;
  interests: string[];
  tags: string[];
  acceptsMarketing: boolean;
  ipAddress: string;
  userAgent: string;
  createdAt: string;
  updatedAt: string;
};

export type SubscriberListResponse = {
  subscribers: NewsletterSubscriber[];
  counts: Record<SubscriberStatus, number>;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export type SubscriberDetailResponse = {
  subscriber: NewsletterSubscriber;
};
