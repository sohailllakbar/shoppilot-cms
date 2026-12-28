"use client";

import { AdminLayout } from "../../components/AdminLayout";
import { AuthGuard } from "../../components/AuthGuard";
import { PageHead } from "../../components/listParts";
import { ProductForm } from "../ProductForm";

export default function NewProductPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-3xl space-y-6 px-4 pb-36 pt-6 sm:px-6 sm:pt-8">
          <PageHead title="Add a product" back={["All products", "/products"]}>You only need a name, a category and a price. You can add the rest later.</PageHead>
          <ProductForm />
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}
