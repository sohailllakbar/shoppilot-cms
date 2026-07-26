export type StoreStatus = "pending" | "active" | "suspended";
export type StorePlan = "free" | "starter" | "pro";

export type Store = {
  _id: string;
  name: string;
  slug: string;
  status: StoreStatus;
  plan: StorePlan;
  owner: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type StoreListResponse = {
  items: Store[];
  pagination: Pagination;
};

export type StoreDetailResponse = {
  store: Store;
};

export type StoreAdmin = {
  id: string;
  name: string;
  email: string;
  role: string;
  storeId: string | null;
};

export type StoreAdminResponse = {
  admin: StoreAdmin;
};
