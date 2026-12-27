import { loadStorefrontApi, type CollectionDetailResponse, type ProductListResponse } from "../../lib/storefront";
import { buildCollectionCatalogQuery, buildProductCatalogQuery, listParts, type CatalogParams } from "./query";

const noPagination = { page: 1, limit: 0, total: 0, totalPages: 1 };

export const loadProductList = async (params: CatalogParams): Promise<ProductListResponse> => {
  const parts = await Promise.all(
    listParts(params.show).map(({ page, limit }) =>
      loadStorefrontApi<ProductListResponse>(`/api/products?${buildProductCatalogQuery(params, page, limit)}`, { items: [], pagination: noPagination })
    )
  );
  return { ...parts[0]!, items: parts.flatMap(({ items }) => items) };
};

export const loadCollection = async (slug: string, params: CatalogParams): Promise<CollectionDetailResponse> => {
  const parts = await Promise.all(
    listParts(params.show).map(({ page, limit }) =>
      loadStorefrontApi<CollectionDetailResponse>(`/api/collections/slug/${slug}?${buildCollectionCatalogQuery(params, page, limit)}`, {
        collection: { _id: "", name: "", slug: "" },
        products: [],
        pagination: noPagination
      })
    )
  );
  return { ...parts[0]!, products: parts.flatMap(({ products }) => products) };
};
