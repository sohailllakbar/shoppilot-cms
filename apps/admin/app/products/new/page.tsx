"use client";

import Link from "next/link";
import { AdminLayout } from "../../components/AdminLayout";
import { AuthGuard } from "../../components/AuthGuard";
import { ProductForm } from "../ProductForm";

export default function NewProductPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-3xl space-y-6 px-4 pb-36 pt-6 sm:px-6 sm:pt-8">
          <header>
            <Link href="/products" className="inline-flex min-h-11 items-center text-sm font-semibold text-zinc-400 hover:text-white">← All products</Link>
            <h1 className="font-admin-heading mt-2 text-3xl font-semibold tracking-tight text-white">Add a product</h1>
            <p className="mt-2 text-base leading-7 text-zinc-400">You only need a name, a category and a price. You can add the rest later.</p>
          </header>
          <ProductForm />
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}
