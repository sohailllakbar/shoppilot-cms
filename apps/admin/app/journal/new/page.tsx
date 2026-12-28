"use client";

import { AdminLayout } from "../../components/AdminLayout";
import { AuthGuard } from "../../components/AuthGuard";
import { FormPage } from "../../components/formParts";
import { ArticleEditor } from "../ArticleEditor";

export default function NewArticle() {
  return (
    <AuthGuard>
      <AdminLayout>
        <FormPage title="Write an article" back={["All articles", "/journal"]} text="Answer one question, the way you answer a customer in your shop.">
          <ArticleEditor />
        </FormPage>
      </AdminLayout>
    </AuthGuard>
  );
}
