import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PageBanner } from "../../components/PageBanner";
import { ProductReviews } from "../../components/ProductReviews";
import { productImage, type Product, type ProductListResponse, loadStorefrontApi } from "../../lib/storefront";
import { useDocumentMeta } from "../../lib/useDocumentMeta";
import { StorePhoto } from "../../components/StorePhoto";

export default function ReviewsPage() {
  useDocumentMeta({ title: "Customer reviews" });
  const [products, setProducts] = useState<Product[] | null>(null);
  const [productId, setProductId] = useState("");
  const [loadError, setLoadError] = useState("");

  const selected = products?.find((product) => product._id === productId);

  useEffect(() => {
    const loadProducts = async () => {
      const response = await loadStorefrontApi<ProductListResponse>("/api/products?page=1&limit=100&isActive=true", {
        items: [],
        pagination: { page: 1, limit: 100, total: 0, totalPages: 1 }
      });
      setProducts(response.items);
      setProductId(response.items[0]?._id ?? "");
    };
    loadProducts().catch((cause: unknown) => setLoadError(cause instanceof Error ? cause.message : "Unable to load reviews"));
  }, []);

  return (
    <>
      <PageBanner title="Customer reviews" current="Reviews" />
      <div className="bg-white">
        {products && !products.length ? (
          <p className="px-4 py-16 text-center text-sm text-slate-500">There are no products to review yet.</p>
        ) : (
          <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
            <div className="flex items-center gap-3 lg:max-w-xl">
              {selected ? (
                <Link to={`/products/${selected.slug}`} className="h-20 w-16 shrink-0 overflow-hidden bg-slate-100">
                  <StorePhoto src={productImage(selected)} alt={selected.name} className="h-full w-full object-cover" />
                </Link>
              ) : <div className="h-20 w-16 shrink-0 bg-slate-100" />}
              <label className="min-w-0 flex-1">
                <span className="mb-1 block text-sm font-semibold text-slate-700">Product</span>
                <select value={productId} onChange={(event) => setProductId(event.target.value)} className="min-h-12 w-full rounded-md border border-slate-300 bg-white px-3 text-base outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10 sm:text-sm">
                  {products?.map((product) => <option key={product._id} value={product._id}>{product.name}</option>)}
                </select>
              </label>
            </div>
            {loadError ? <p role="alert" className="bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{loadError}</p> : null}
            {selected ? <h2 className="sr-only">Reviews of {selected.name}</h2> : null}
            {productId ? <ProductReviews key={productId} productId={productId} formOpen /> : null}
          </div>
        )}
      </div>
    </>
  );
}
