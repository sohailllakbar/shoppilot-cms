"use client";

import { useParams } from "next/navigation";
import { AdminLayout } from "../../components/AdminLayout";
import { AuthGuard } from "../../components/AuthGuard";
import { FormPage } from "../../components/formParts";
import { ListState } from "../../components/listParts";
import { useData } from "../../lib/useData";
import { PageEditor } from "../PageEditor";
import type { PageDetailResponse } from "../types";

export default function TextPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <TextPageDetail />
      </AdminLayout>
    </AuthGuard>
  );
}

function TextPageDetail() {
  const { id } = useParams<{ id: string }>();
  const { data, error, mutate } = useData<PageDetailResponse>(`/api/pages/${id}`);
  const page = data?.page._id === id ? data.page : null;
  return (
    <FormPage title={page?.title ?? "Page"} back={["All pages", "/pages"]} text={page ? (page.status === "published" ? "Shown in your store" : "Hidden: shoppers cannot see it") : null}>
      <ListState error={error} problem="This page could not load. Please try again." onRetry={() => void mutate()} isLoading={!page} isEmpty={false} empty={null}>
        {page ? <PageEditor key={page._id} page={page} /> : null}
      </ListState>
    </FormPage>
  );
}
