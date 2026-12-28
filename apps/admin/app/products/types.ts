import type { SizeChart } from "@shoppilot/shared";

export type Category = {
  _id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

/** The size chart only comes with a single product, not with lists. */
export type ProductCategory = string | (Pick<Category, "_id" | "name" | "slug"> & { sizeChart?: SizeChart | null }) | null;

export type ProductAttributeFieldType = "text" | "textarea" | "number" | "boolean" | "select" | "multiSelect" | "color" | "measurement" | "url";

export type ProductAttributeValue = {
  id: string;
  definition?: string | null;
  key: string;
  label: string;
  type: ProductAttributeFieldType;
  group?: string | null;
  groupLabel?: string;
  value?: string | number | boolean | string[] | null;
  measurement?: { value: number; unit: string } | null;
  unit?: string;
  showOnStorefront: boolean;
  useForVariants: boolean;
  order: number;
  source: "definition" | "custom";
};

export type ProductOptionChoice = {
  id: string;
  label: string;
  value: string;
  colorHex?: string;
  image?: string;
  order: number;
  enabled: boolean;
};

export type ProductOption = {
  id: string;
  definition?: string | null;
  name: string;
  key: string;
  type: "select" | "button" | "color";
  required: boolean;
  showOnStorefront: boolean;
  supportLabel?: string;
  supportUrl?: string;
  order: number;
  choices: ProductOptionChoice[];
  source: "definition" | "legacy" | "custom";
};

export type ProductVariantOptionValue = {
  optionId: string;
  optionLabel: string;
  valueId: string;
  valueLabel: string;
};

export type ProductVariant = {
  id: string;
  title: string;
  optionSignature: string;
  optionValues: ProductVariantOptionValue[];
  sku: string;
  price: number | null;
  discountPrice: number | null;
  stock: number;
  image: string;
  enabled: boolean;
};

export type Product = {
  _id: string;
  /** Came with the store. It is the owner's own as soon as they save it. */
  isSample?: boolean;
  name: string;
  slug: string;
  description: string;
  shortDescription: string;
  category: ProductCategory;
  price: number;
  /** What shoppers pay now. While a sale runs, that is the sale's price. */
  discountPrice: number | null;
  /** The sale this product is in, with the prices it goes back to. */
  sale?: { name: string; percent: number; discountPrice: number | null; variants: Array<{ id: string; discountPrice: number | null }> } | null;
  saleEndsAt?: string | null;
  images: string[];
  sizes: string[];
  colors: string[];
  attributes?: ProductAttributeValue[];
  options?: ProductOption[];
  variants?: ProductVariant[];
  stock: number;
  sku: string;
  tags: string[];
  isFeatured: boolean;
  isActive: boolean;
  saleLabel: string;
  metaTitle: string;
  metaDescription: string;
  /** Products when one product is asked for, only ids in lists. */
  goesWith?: Array<string | (Pick<Product, "_id" | "name" | "images" | "isActive"> & Partial<Pick<Product, "price" | "discountPrice">>)>;
  photoStory?: Array<{ image: string; title: string; text: string }>;
  beforeAfter?: { before: string; after: string; note: string } | null;
  personalText?: { label: string; hint: string; maxLength: number; isRequired: boolean } | null;
  /** About how many days one lasts, for things that run out. */
  lastsDays?: number | null;
  createdAt: string;
  updatedAt: string;
};

export type ProductListResponse = {
  items: Product[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export type ProductDetailResponse = {
  product: Product;
};

export type CategoryListResponse = {
  items: Category[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};
