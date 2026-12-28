"use client";

import { useParams } from "next/navigation";
import { AdminLayout } from "../../components/AdminLayout";
import { AuthGuard } from "../../components/AuthGuard";
import { FormPage } from "../../components/formParts";
import { ListState } from "../../components/listParts";
import { useData } from "../../lib/useData";
import { useStoreSettings } from "../../lib/useMoney";
import { articleState } from "../articleData";
import { ArticleEditor } from "../ArticleEditor";
import type { ArticleDetailResponse } from "../types";

export default function OneArticle() {
  return (
    <AuthGuard>
      <AdminLayout>
        <ArticleDetail />
      </AdminLayout>
    </AuthGuard>
  );
}

function ArticleDetail() {
  const { id } = useParams<{ id: string }>();
  const store = useStoreSettings();
  const { data, error, mutate } = useData<ArticleDetailResponse>(`/api/articles/${id}`);
  const article = data?.article._id === id ? data.article : null;
  return (
    <FormPage title={article?.title ?? "Article"} back={["All articles", "/journal"]} text={article ? articleState(article, store?.timezone).text : null}>
      {/* The day of the article is read in the time zone of the store, so both have to be here. */}
      <ListState error={error} problem="This article could not load. Please try again." onRetry={() => void mutate()} isLoading={!article || !store} isEmpty={false} empty={null}>
        {article && store ? <ArticleEditor key={article._id} article={article} timeZone={store.timezone} /> : null}
      </ListState>
    </FormPage>
  );
}
