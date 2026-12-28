"use client";

import { AdminLayout } from "../../components/AdminLayout";
import { AuthGuard } from "../../components/AuthGuard";
import { FormPage } from "../../components/formParts";
import { PageEditor } from "../PageEditor";

export default function NewTextPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <FormPage title="Add a page" back={["All pages", "/pages"]} text="A page with text, such as About us or Delivery and returns.">
          <PageEditor />
        </FormPage>
      </AdminLayout>
    </AuthGuard>
  );
}
