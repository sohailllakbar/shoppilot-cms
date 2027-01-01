"use client";

import { AdminLayout } from "../../components/AdminLayout";
import { AuthGuard } from "../../components/AuthGuard";
import { FormPage } from "../../components/formParts";
import { here } from "../../lib/local";
import { CollectionForm } from "../CollectionForm";

export default function NewCollectionPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <FormPage title="Add a collection" back={["All collections", "/collections"]} text={`A page of its own for some of your products, such as ${here().feast} gifts or New arrivals.`}>
          <CollectionForm />
        </FormPage>
      </AdminLayout>
    </AuthGuard>
  );
}
