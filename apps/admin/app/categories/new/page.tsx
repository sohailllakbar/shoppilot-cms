"use client";

import { AdminLayout } from "../../components/AdminLayout";
import { AuthGuard } from "../../components/AuthGuard";
import { FormPage } from "../../components/formParts";
import { CategoryForm } from "../CategoryForm";

export default function NewCategoryPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <FormPage title="Add a category" back={["All categories", "/categories"]} text="A name is enough. You choose the category of a product on the page of that product.">
          <CategoryForm />
        </FormPage>
      </AdminLayout>
    </AuthGuard>
  );
}
