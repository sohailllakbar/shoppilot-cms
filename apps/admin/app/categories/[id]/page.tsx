"use client";

import { useParams } from "next/navigation";
import { AdminLayout } from "../../components/AdminLayout";
import { AuthGuard } from "../../components/AuthGuard";
import { FormPage } from "../../components/formParts";
import { ListState } from "../../components/listParts";
import { useData } from "../../lib/useData";
import { CategoryForm } from "../CategoryForm";
import type { CategoryDetailResponse } from "../types";

export default function CategoryPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <CategoryDetail />
      </AdminLayout>
    </AuthGuard>
  );
}

function CategoryDetail() {
  const { id } = useParams<{ id: string }>();
  const { data, error, mutate } = useData<CategoryDetailResponse>(`/api/categories/${id}`);
  const category = data?.category._id === id ? data.category : null;
  return (
    <FormPage title={category?.name ?? "Category"} back={["All categories", "/categories"]} text={category ? (category.isActive ? "Shown in your store" : "Hidden: shoppers cannot see it") : null}>
      <ListState error={error} problem="This category could not load. Please try again." onRetry={() => void mutate()} isLoading={!category} isEmpty={false} empty={null}>
        {category ? <CategoryForm key={category._id} category={category} /> : null}
      </ListState>
    </FormPage>
  );
}
