"use client";

import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { AdminLayout } from "../../components/AdminLayout";
import { useAdminToast } from "../../components/AdminToast";
import { AuthGuard } from "../../components/AuthGuard";
import { RowButton } from "../../components/simpleForm";
import { PageHead } from "../../components/listParts";
import { apiFetch, getApiErrorMessage } from "../../lib/api";
import { storefrontUrl } from "../../lib/storefront";
import { ProductForm } from "../ProductForm";
import type { Product, ProductDetailResponse } from "../types";
import { ask } from "../../components/AskWindow";
import { deleteProductQuestion } from "../productData";
import { SampleBadge } from "../SampleNotice";

export default function ProductPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useAdminToast();
  const [product, setProduct] = useState<Product | null>(null);
  const [error, setError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      setProduct((await apiFetch<ProductDetailResponse>(`/api/products/${id}`)).data?.product ?? null);
    } catch (cause) {
      setError(getApiErrorMessage(cause, "The product could not be loaded. Please try again."));
    }
  }, [id]);

  useEffect(() => {
    setProduct(null);
    void load();
  }, [load]);

  const remove = async () => {
    if (!product || !(await ask(deleteProductQuestion(product.name)))) return;
    setIsDeleting(true);
    try {
      await apiFetch(`/api/products/${product._id}`, { method: "DELETE" });
      toast.success(`${product.name} was deleted.`);
      router.replace("/products");
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "The product could not be deleted. Please try again."));
      setIsDeleting(false);
    }
  };

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-3xl space-y-6 px-4 pb-36 pt-6 sm:px-6 sm:pt-8">
          <PageHead title={product?.name ?? "Product"} back={["All products", "/products"]} store={product?.isActive ? ["Open it in the store", storefrontUrl(`/products/${product.slug}`)] : undefined}>
            {product ? (product.isActive ? "Shown in the store" : "Hidden: shoppers cannot see it") : null}
          </PageHead>

          {product?.isSample ? (
            <p className="rounded-2xl border border-sky-500/30 bg-sky-500/10 p-4 text-sm leading-6 text-sky-100"><SampleBadge /> Put your own photo, name and price here. As soon as you save, this product is yours, and it stays when the samples leave.</p>
          ) : null}
          {error ? (
            <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-900/60 bg-red-950/50 p-4 text-sm text-red-300">
              {error} <RowButton onClick={() => void load()}>Try again</RowButton>
            </div>
          ) : null}
          {!product && !error ? <p className="py-16 text-center text-zinc-400">Loading…</p> : null}

          {product ? (
            <>
              <ProductForm key={product._id} product={product} onSaved={setProduct} />
              <section className="rounded-3xl border border-red-900/40 bg-zinc-950 p-4 sm:p-6">
                <h2 className="text-lg font-semibold text-strong">Delete this product</h2>
                <p className="mb-4 mt-1 text-sm leading-6 text-zinc-400">Earlier orders keep its name and price. You cannot undo this.</p>
                <RowButton danger disabled={isDeleting} onClick={() => void remove()}>{isDeleting ? "Deleting…" : "Delete product"}</RowButton>
              </section>
            </>
          ) : null}
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}
