export type ReviewStatus = "pending" | "approved" | "rejected";

export type ReviewProduct = {
  _id?: string;
  name?: string | null;
  slug?: string | null;
  images?: string[] | null;
};

export type Review = {
  _id: string;
  product: string | ReviewProduct | null;
  customerName?: string | null;
  customerEmail?: string | null;
  rating: number;
  title?: string | null;
  comment?: string | null;
  images?: string[] | null;
  status: ReviewStatus;
  isFeatured: boolean;
  /** Came from the link that only a buyer gets. They may give only stars, and no email. */
  isBuyer?: boolean;
  createdAt?: string | null;
  updatedAt?: string | null;
};

export type ReviewListResponse = {
  reviews: Review[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  summary?: {
    total: number;
    pending: number;
    approved: number;
    rejected: number;
    featured: number;
    averageRating: number;
    missingProducts: number;
  };
};

export type ReviewDetailResponse = {
  review: Review;
};
