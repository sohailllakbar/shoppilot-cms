import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { EmptyNote } from "../../components/EmptyNote";
import { PageBanner } from "../../components/PageBanner";
import { ProductReviews } from "../../components/ProductReviews";
import { productImage, type Product, type ProductListResponse, loadStorefrontApi } from "../../lib/storefront";
import { useDocumentMeta } from "../../lib/useDocumentMeta";
import { StorePhoto } from "../../components/StorePhoto";
import { Notice, SelectField } from "../../components/TextField";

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
    loadProducts().catch((cause: unknown) => setLoadError(cause instanceof Error ? cause.message : "We could not load the reviews. Please try again."));
  }, []);

  return (
    <>
      <PageBanner title="Customer reviews" current="Reviews" />
      <div className="bg-white">
        {products && !products.length ? (
          <EmptyNote icon="chat" title="No reviews yet" text="There are no products to review yet." />
        ) : (
          <div className="mx-auto max-w-6xl space-y-6 px-4 pb-14 pt-2 sm:px-6 sm:pb-20">
            <div className="flex items-center gap-3 lg:max-w-xl">
              {selected ? (
                <Link to={`/products/${selected.slug}`} className="h-20 w-16 shrink-0 overflow-hidden bg-slate-100">
                  <StorePhoto src={productImage(selected)} alt={selected.name} className="h-full w-full object-cover" />
                </Link>
              ) : <div className="h-20 w-16 shrink-0 bg-slate-100" />}
              <div className="min-w-0 flex-1"><SelectField label="Reviews of" value={productId} onChange={setProductId} options={(products ?? []).map((product) => [product._id, product.name] as const)} /></div>
            </div>
            {loadError ? <Notice tone="bad">{loadError}</Notice> : null}
            {selected ? <h2 className="sr-only">Reviews of {selected.name}</h2> : null}
            {productId ? <ProductReviews key={productId} productId={productId} formOpen /> : null}
          </div>
        )}
      </div>
    </>
  );
}
