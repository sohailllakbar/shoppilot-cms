"use client";

import { useParams } from "next/navigation";
import { AdminLayout } from "../../components/AdminLayout";
import { AuthGuard } from "../../components/AuthGuard";
import { FormPage } from "../../components/formParts";
import { ListState } from "../../components/listParts";
import { useData } from "../../lib/useData";
import type { ProductListResponse } from "../../products/types";
import { CollectionForm } from "../CollectionForm";
import type { CollectionDetailResponse } from "../types";

export default function CollectionPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <CollectionDetail />
      </AdminLayout>
    </AuthGuard>
  );
}

function CollectionDetail() {
  const { id } = useParams<{ id: string }>();
  const { data, error, mutate } = useData<CollectionDetailResponse>(`/api/collections/${id}`);
  const collection = data?.collection._id === id ? data.collection : null;
  const chosen = collection?.linkedProducts ?? [];
  const products = useData<ProductListResponse>(chosen.length ? `/api/products?limit=100&ids=${chosen.slice(0, 100).join(",")}` : null);
  const isReady = collection && (!chosen.length || products.data);

  return (
    <FormPage title={collection?.name ?? "Collection"} back={["All collections", "/collections"]} text={collection ? (collection.isActive ? "Shown in your store" : "Hidden: shoppers cannot see it") : null}>
      <ListState
        error={error ?? products.error}
        problem="This collection could not load. Please try again."
        onRetry={() => {
          void mutate();
          void products.mutate();
        }}
        isLoading={!isReady}
        isEmpty={false}
        empty={null}
      >
        {isReady ? <CollectionForm key={collection._id} collection={collection} products={products.data?.items} /> : null}
      </ListState>
    </FormPage>
  );
}
