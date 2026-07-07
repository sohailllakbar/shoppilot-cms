export type FAQCategory = "general" | "orders" | "shipping" | "returns" | "payments" | "products" | "account" | "technical" | "other";

export type FAQ = {
  _id: string;
  question: string;
  answer: string;
  slug: string;
  category: FAQCategory;
  tags: string[];
  isActive: boolean;
  isFeatured: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type FAQListResponse = {
  faqs: FAQ[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export type FAQDetailResponse = {
  faq: FAQ;
};
