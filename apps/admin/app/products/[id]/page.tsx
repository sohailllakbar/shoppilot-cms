// "use client";

// import Link from "next/link";
// import { useParams, useRouter } from "next/navigation";
// import { useEffect, useState } from "react";
// import type { FormEvent } from "react";
// import { AdminLayout } from "../../components/AdminLayout";
// import { AuthGuard } from "../../components/AuthGuard";
// import { apiFetch } from "../../lib/api";
// import { ProductAttributesEditor } from "../ProductAttributesEditor";
// import type { Category, CategoryListResponse, Product, ProductDetailResponse } from "../types";
// import type { ProductAttributeValue, ProductOption, ProductVariant } from "../types";

// const formatMoney = (value: number) => `PKR ${new Intl.NumberFormat("en-PK").format(value)}`;
// const slugify = (value: string) =>
//   value
//     .toLowerCase()
//     .trim()
//     .replace(/[^a-z0-9]+/g, "-")
//     .replace(/^-+|-+$/g, "");
// const splitList = (value: string) =>
//   value
//     .split(",")
//     .map((item) => item.trim())
//     .filter(Boolean);
// const categoryId = (category: Product["category"]) => {
//   if (!category) return "";
//   return typeof category === "string" ? category : category._id;
// };
// const categoryName = (category: Product["category"]) => {
//   if (!category) return "No category";
//   return typeof category === "string" ? category : category.name;
// };
// const isValidUrl = (value: string) => {
//   try {
//     new URL(value);
//     return true;
//   } catch {
//     return false;
//   }
// };

// export default function ProductDetailPage() {
//   const params = useParams<{ id: string }>();
//   const router = useRouter();
//   const productId = params.id;
//   const [product, setProduct] = useState<Product | null>(null);
//   const [categories, setCategories] = useState<Category[]>([]);
//   const [form, setForm] = useState({
//     name: "",
//     slug: "",
//     category: "",
//     price: "0",
//     discountPrice: "",
//     stock: "0",
//     sku: "",
//     shortDescription: "",
//     description: "",
//     images: "",
//     sizes: "",
//     colors: "",
//     tags: "",
//     saleLabel: "",
//     metaTitle: "",
//     metaDescription: "",
//     isFeatured: false,
//     isActive: true
//   });
//   const [message, setMessage] = useState("");
//   const [error, setError] = useState("");
//   const [isLoading, setIsLoading] = useState(true);
//   const [isSaving, setIsSaving] = useState(false);
//   const [attributes, setAttributes] = useState<ProductAttributeValue[]>([]);
//   const [options, setOptions] = useState<ProductOption[]>([]);
//   const [variants, setVariants] = useState<ProductVariant[]>([]);

//   const syncForm = (loadedProduct: Product | null) => {
//     setProduct(loadedProduct);
//     setAttributes(loadedProduct?.attributes ?? []);
//     setOptions(loadedProduct?.options ?? []);
//     setVariants(loadedProduct?.variants ?? []);
//     setForm({
//       name: loadedProduct?.name ?? "",
//       slug: loadedProduct?.slug ?? "",
//       category: loadedProduct ? categoryId(loadedProduct.category) : "",
//       price: String(loadedProduct?.price ?? 0),
//       discountPrice: loadedProduct?.discountPrice === null || loadedProduct?.discountPrice === undefined ? "" : String(loadedProduct.discountPrice),
//       stock: String(loadedProduct?.stock ?? 0),
//       sku: loadedProduct?.sku ?? "",
//       shortDescription: loadedProduct?.shortDescription ?? "",
//       description: loadedProduct?.description ?? "",
//       images: loadedProduct?.images.join(", ") ?? "",
//       sizes: loadedProduct?.sizes.join(", ") ?? "",
//       colors: loadedProduct?.colors.join(", ") ?? "",
//       tags: loadedProduct?.tags.join(", ") ?? "",
//       saleLabel: loadedProduct?.saleLabel ?? "",
//       metaTitle: loadedProduct?.metaTitle ?? "",
//       metaDescription: loadedProduct?.metaDescription ?? "",
//       isFeatured: loadedProduct?.isFeatured ?? false,
//       isActive: loadedProduct?.isActive ?? true
//     });
//   };

//   const loadProduct = async () => {
//     setIsLoading(true);
//     setError("");
//     try {
//       const response = await apiFetch<ProductDetailResponse>(`/api/products/${productId}`);
//       syncForm(response.data?.product ?? null);
//     } catch (loadError) {
//       setError(loadError instanceof Error ? loadError.message : "Unable to load product");
//     } finally {
//       setIsLoading(false);
//     }
//   };

//   const loadCategories = async () => {
//     try {
//       const response = await apiFetch<CategoryListResponse>("/api/categories?page=1&limit=100");
//       setCategories(response.data?.items ?? []);
//     } catch {
//       setCategories([]);
//     }
//   };

//   useEffect(() => {
//     void loadProduct();
//     void loadCategories();
//   }, [productId]);

//   const updateForm = (field: keyof typeof form, value: string | boolean) => {
//     setForm((current) => ({ ...current, [field]: value }));
//   };

//   const saveProduct = async (event: FormEvent<HTMLFormElement>) => {
//     event.preventDefault();
//     setIsSaving(true);
//     setMessage("");
//     setError("");
//     const price = Number(form.price);
//     const discountPrice = form.discountPrice ? Number(form.discountPrice) : null;
//     const stock = Number(form.stock);
//     const imageUrls = splitList(form.images);

//     if (!form.name.trim()) {
//       setError("Product name is required.");
//       setIsSaving(false);
//       return;
//     }
//     if (!form.category) {
//       setError("Category is required.");
//       setIsSaving(false);
//       return;
//     }
//     if (!form.sku.trim()) {
//       setError("SKU is required.");
//       setIsSaving(false);
//       return;
//     }
//     if (!Number.isFinite(price) || price < 0) {
//       setError("Price must be zero or greater.");
//       setIsSaving(false);
//       return;
//     }
//     if (discountPrice !== null && (!Number.isFinite(discountPrice) || discountPrice < 0)) {
//       setError("Discount price must be zero or greater.");
//       setIsSaving(false);
//       return;
//     }
//     if (discountPrice !== null && discountPrice > price) {
//       setError("Discount price cannot be greater than price.");
//       setIsSaving(false);
//       return;
//     }
//     if (!Number.isInteger(stock) || stock < 0) {
//       setError("Stock must be a whole number zero or greater.");
//       setIsSaving(false);
//       return;
//     }
//     if (imageUrls.some((url) => !isValidUrl(url))) {
//       setError("Every image URL must be a valid URL.");
//       setIsSaving(false);
//       return;
//     }

//     try {
//       const response = await apiFetch<ProductDetailResponse>(`/api/products/${productId}`, {
//         method: "PATCH",
//         body: JSON.stringify({
//           name: form.name,
//           slug: form.slug || slugify(form.name),
//           category: form.category,
//           price,
//           discountPrice,
//           stock,
//           sku: form.sku,
//           shortDescription: form.shortDescription,
//           description: form.description,
//           images: imageUrls,
//           sizes: splitList(form.sizes),
//           colors: splitList(form.colors),
//           attributes,
//           options,
//           variants,
//           tags: splitList(form.tags),
//           saleLabel: form.saleLabel,
//           metaTitle: form.metaTitle,
//           metaDescription: form.metaDescription,
//           isFeatured: form.isFeatured,
//           isActive: form.isActive
//         })
//       });
//       syncForm(response.data?.product ?? null);
//       setMessage("Product updated successfully.");
//     } catch (saveError) {
//       setError(saveError instanceof Error ? saveError.message : "Unable to update product");
//     } finally {
//       setIsSaving(false);
//     }
//   };

//   const deleteProduct = async () => {
//     if (!product) return;
//     const confirmed = window.confirm(`Delete product "${product.name}"?`);
//     if (!confirmed) return;

//     setMessage("");
//     setError("");
//     try {
//       await apiFetch(`/api/products/${productId}`, { method: "DELETE" });
//       router.replace("/products");
//     } catch (deleteError) {
//       setError(deleteError instanceof Error ? deleteError.message : "Unable to delete product");
//     }
//   };

//   const previewImage = splitList(form.images)[0] ?? product?.images[0] ?? "";

//   return (
//     <AuthGuard>
//       <AdminLayout>
//         <div className="mx-auto max-w-7xl space-y-6">
//           <section className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
//             <div>
//               <Link href="/products" className="text-sm font-semibold text-slate-500 hover:text-slate-950">
//                 Back to products
//               </Link>
//               <h1 className="mt-2 text-2xl font-semibold text-slate-950">{product?.name ?? "Product detail"}</h1>
//               <p className="mt-1 text-sm text-slate-500">{product?.sku ?? "Loading product catalog data..."}</p>
//             </div>
//             {product ? (
//               <div className="flex flex-wrap gap-2">
//                 <span className={`rounded-full px-3 py-1.5 text-xs font-bold ring-1 ${product.isActive ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-slate-100 text-slate-700 ring-slate-200"}`}>
//                   {product.isActive ? "Active" : "Inactive"}
//                 </span>
//                 {product.isFeatured ? <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 ring-1 ring-blue-200">Featured</span> : null}
//               </div>
//             ) : null}
//           </section>

//           {isLoading ? <div className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500 shadow-sm">Loading product...</div> : null}
//           {error ? <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">{error}</div> : null}
//           {message ? <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-700">{message}</div> : null}

//           {product ? (
//             <>
//               <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
//                 <InfoCard label="Price" value={formatMoney(product.discountPrice ?? product.price)} />
//                 <InfoCard label="Stock" value={String(product.stock)} />
//                 <InfoCard label="Category" value={categoryName(product.category)} />
//                 <InfoCard label="Images" value={String(product.images.length)} />
//               </section>

//               <section className="grid gap-6 xl:grid-cols-[1fr_0.75fr]">
//                 <form className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm" onSubmit={saveProduct}>
//                   <h2 className="text-lg font-semibold text-slate-950">Product details</h2>
//                   <div className="mt-5 grid gap-3 lg:grid-cols-2">
//                     <Input label="Product name" value={form.name} onChange={(value) => updateForm("name", value)} />
//                     <Input label="Slug" value={form.slug} onChange={(value) => updateForm("slug", slugify(value))} />
//                     <label className="block">
//                       <span className="mb-2 block text-sm font-semibold text-slate-700">Category</span>
//                       <select
//                         value={form.category}
//                         onChange={(event) => updateForm("category", event.target.value)}
//                         className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
//                       >
//                         <option value="">Select category</option>
//                         {categories.map((item) => (
//                           <option key={item._id} value={item._id}>
//                             {item.name}
//                           </option>
//                         ))}
//                       </select>
//                     </label>
//                     <Input label="SKU" value={form.sku} onChange={(value) => updateForm("sku", value)} />
//                     <Input label="Price" value={form.price} onChange={(value) => updateForm("price", value)} type="number" />
//                     <Input label="Discount price" value={form.discountPrice} onChange={(value) => updateForm("discountPrice", value)} type="number" />
//                     <Input label="Stock" value={form.stock} onChange={(value) => updateForm("stock", value)} type="number" />
//                     <Input label="Sale label" value={form.saleLabel} onChange={(value) => updateForm("saleLabel", value)} />
//                   </div>
//                   <div className="mt-4 grid gap-3 lg:grid-cols-2">
//                     <Textarea label="Short description" value={form.shortDescription} onChange={(value) => updateForm("shortDescription", value)} />
//                     <Textarea label="Description" value={form.description} onChange={(value) => updateForm("description", value)} />
//                   </div>
//                   <div className="mt-4 grid gap-3 lg:grid-cols-2">
//                     <Input label="Image URLs, comma separated" value={form.images} onChange={(value) => updateForm("images", value)} />
//                     <Input label="Sizes, comma separated" value={form.sizes} onChange={(value) => updateForm("sizes", value)} />
//                     <Input label="Colors, comma separated" value={form.colors} onChange={(value) => updateForm("colors", value)} />
//                     <Input label="Tags, comma separated" value={form.tags} onChange={(value) => updateForm("tags", value)} />
//                     <Input label="Meta title" value={form.metaTitle} onChange={(value) => updateForm("metaTitle", value)} />
//                     <Input label="Meta description" value={form.metaDescription} onChange={(value) => updateForm("metaDescription", value)} />
//                   </div>
//                   <div className="mt-5">
//                     <ProductAttributesEditor
//                       attributes={attributes}
//                       options={options}
//                       variants={variants}
//                       baseSku={form.sku}
//                       baseStock={Number(form.stock || 0)}
//                       onAttributesChange={setAttributes}
//                       onOptionsChange={setOptions}
//                       onVariantsChange={setVariants}
//                     />
//                   </div>
//                   <div className="mt-5 flex flex-wrap items-center gap-3">
//                     <label className="flex h-10 items-center gap-2 rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-700">
//                       <input type="checkbox" checked={form.isActive} onChange={(event) => updateForm("isActive", event.target.checked)} className="h-4 w-4 rounded border-slate-300" />
//                       Active
//                     </label>
//                     <label className="flex h-10 items-center gap-2 rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-700">
//                       <input type="checkbox" checked={form.isFeatured} onChange={(event) => updateForm("isFeatured", event.target.checked)} className="h-4 w-4 rounded border-slate-300" />
//                       Featured
//                     </label>
//                     <button type="submit" disabled={isSaving} className="h-10 rounded-lg bg-slate-950 px-4 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400">
//                       {isSaving ? "Saving..." : "Save product"}
//                     </button>
//                   </div>
//                 </form>

//                 <div className="space-y-4">
//                   <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
//                     <h2 className="text-lg font-semibold text-slate-950">Product preview</h2>
//                     <div className="mt-4 overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
//                       {previewImage ? (
//                         // eslint-disable-next-line @next/next/no-img-element
//                         <img src={previewImage} alt={product.name} className="aspect-[4/3] w-full object-cover" />
//                       ) : (
//                         <div className="flex aspect-[4/3] items-center justify-center text-sm font-semibold text-slate-400">No image</div>
//                       )}
//                     </div>
//                     <div className="mt-4 space-y-2">
//                       <p className="font-semibold text-slate-950">{product.name}</p>
//                       <p className="text-sm text-slate-500">{product.shortDescription || "No short description"}</p>
//                       <div className="flex flex-wrap gap-1.5">
//                         {product.tags.length ? product.tags.map((tag) => <span key={tag} className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600">{tag}</span>) : null}
//                       </div>
//                     </div>
//                   </section>

//                   <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
//                     <h2 className="text-lg font-semibold text-slate-950">Delete</h2>
//                     <p className="mt-1 text-sm leading-6 text-slate-500">Delete removes the product from the catalog API. Use carefully when inventory or orders may reference it.</p>
//                     <button type="button" onClick={deleteProduct} className="mt-4 rounded-lg border border-red-200 bg-white px-4 py-3 text-sm font-semibold text-red-700 hover:bg-red-50">
//                       Delete product
//                     </button>
//                   </section>
//                 </div>
//               </section>
//             </>
//           ) : null}
//         </div>
//       </AdminLayout>
//     </AuthGuard>
//   );
// }

// function InfoCard({ label, value }: { label: string; value: string }) {
//   return (
//     <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
//       <p className="text-sm font-semibold text-slate-500">{label}</p>
//       <p className="mt-3 text-2xl font-semibold text-slate-950">{value}</p>
//     </article>
//   );
// }

// function Input({ label, value, onChange, type = "text" }: { label: string; value: string; onChange: (value: string) => void; type?: string }) {
//   return (
//     <label className="block">
//       <span className="mb-2 block text-sm font-semibold text-slate-700">{label}</span>
//       <input
//         type={type}
//         value={value}
//         onChange={(event) => onChange(event.target.value)}
//         className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
//       />
//     </label>
//   );
// }

// function Textarea({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
//   return (
//     <label className="block">
//       <span className="mb-2 block text-sm font-semibold text-slate-700">{label}</span>
//       <textarea
//         value={value}
//         onChange={(event) => onChange(event.target.value)}
//         rows={4}
//         className="w-full resize-none rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
//       />
//     </label>
//   );
// }


// --- above original code---//


"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../../components/AdminLayout";
import { useAdminToast } from "../../components/AdminToast";
import { AuthGuard } from "../../components/AuthGuard";
import { apiFetch } from "../../lib/api";
import { ProductAttributesEditor } from "../ProductAttributesEditor";
import type { Category, CategoryListResponse, Product, ProductDetailResponse } from "../types";
import type { ProductAttributeValue, ProductOption, ProductVariant } from "../types";

const formatMoney = (value: number) => `PKR ${new Intl.NumberFormat("en-PK").format(value)}`;
const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
const splitList = (value: string) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
const categoryId = (category: Product["category"]) => {
  if (!category) return "";
  return typeof category === "string" ? category : category._id;
};
const categoryName = (category: Product["category"]) => {
  if (!category) return "No category";
  return typeof category === "string" ? category : category.name;
};
const isValidUrl = (value: string) => {
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
};

export default function ProductDetailPage() {
  const toast = useAdminToast();
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const productId = params.id;
  const [product, setProduct] = useState<Product | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState({
    name: "",
    slug: "",
    category: "",
    price: "0",
    discountPrice: "",
    stock: "0",
    sku: "",
    shortDescription: "",
    description: "",
    images: "",
    sizes: "",
    colors: "",
    tags: "",
    saleLabel: "",
    metaTitle: "",
    metaDescription: "",
    isFeatured: false,
    isActive: true
  });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [attributes, setAttributes] = useState<ProductAttributeValue[]>([]);
  const [options, setOptions] = useState<ProductOption[]>([]);
  const [variants, setVariants] = useState<ProductVariant[]>([]);

  const syncForm = (loadedProduct: Product | null) => {
    setProduct(loadedProduct);
    setAttributes(loadedProduct?.attributes ?? []);
    setOptions(loadedProduct?.options ?? []);
    setVariants(loadedProduct?.variants ?? []);
    setForm({
      name: loadedProduct?.name ?? "",
      slug: loadedProduct?.slug ?? "",
      category: loadedProduct ? categoryId(loadedProduct.category) : "",
      price: String(loadedProduct?.price ?? 0),
      discountPrice: loadedProduct?.discountPrice === null || loadedProduct?.discountPrice === undefined ? "" : String(loadedProduct.discountPrice),
      stock: String(loadedProduct?.stock ?? 0),
      sku: loadedProduct?.sku ?? "",
      shortDescription: loadedProduct?.shortDescription ?? "",
      description: loadedProduct?.description ?? "",
      images: loadedProduct?.images.join(", ") ?? "",
      sizes: loadedProduct?.sizes.join(", ") ?? "",
      colors: loadedProduct?.colors.join(", ") ?? "",
      tags: loadedProduct?.tags.join(", ") ?? "",
      saleLabel: loadedProduct?.saleLabel ?? "",
      metaTitle: loadedProduct?.metaTitle ?? "",
      metaDescription: loadedProduct?.metaDescription ?? "",
      isFeatured: loadedProduct?.isFeatured ?? false,
      isActive: loadedProduct?.isActive ?? true
    });
  };

  const loadProduct = async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await apiFetch<ProductDetailResponse>(`/api/products/${productId}`);
      syncForm(response.data?.product ?? null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load product");
    } finally {
      setIsLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const response = await apiFetch<CategoryListResponse>("/api/categories?page=1&limit=100");
      setCategories(response.data?.items ?? []);
    } catch {
      setCategories([]);
    }
  };

  useEffect(() => {
    void loadProduct();
    void loadCategories();
  }, [productId]);

  const updateForm = (field: keyof typeof form, value: string | boolean) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const saveProduct = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setMessage("");
    setError("");
    const price = Number(form.price);
    const discountPrice = form.discountPrice ? Number(form.discountPrice) : null;
    const stock = Number(form.stock);
    const imageUrls = splitList(form.images);

    if (!form.name.trim()) {
      setError("Product name is required.");
      toast.error("Product name is required.");
      setIsSaving(false);
      return;
    }
    if (!form.category) {
      setError("Category is required.");
      toast.error("Category is required.");
      setIsSaving(false);
      return;
    }
    if (!form.sku.trim()) {
      setError("SKU is required.");
      toast.error("SKU is required.");
      setIsSaving(false);
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      setError("Price must be zero or greater.");
      toast.error("Price must be zero or greater.");
      setIsSaving(false);
      return;
    }
    if (discountPrice !== null && (!Number.isFinite(discountPrice) || discountPrice < 0)) {
      setError("Discount price must be zero or greater.");
      toast.error("Discount price must be zero or greater.");
      setIsSaving(false);
      return;
    }
    if (discountPrice !== null && discountPrice > price) {
      setError("Discount price cannot be greater than price.");
      toast.error("Discount price cannot be greater than price.");
      setIsSaving(false);
      return;
    }
    if (!Number.isInteger(stock) || stock < 0) {
      setError("Stock must be a whole number zero or greater.");
      toast.error("Stock must be a whole number zero or greater.");
      setIsSaving(false);
      return;
    }
    if (imageUrls.some((url) => !isValidUrl(url))) {
      setError("Every image URL must be a valid URL.");
      toast.error("Every image URL must be a valid URL.");
      setIsSaving(false);
      return;
    }

    try {
      const response = await apiFetch<ProductDetailResponse>(`/api/products/${productId}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: form.name,
          slug: form.slug || slugify(form.name),
          category: form.category,
          price,
          discountPrice,
          stock,
          sku: form.sku,
          shortDescription: form.shortDescription,
          description: form.description,
          images: imageUrls,
          sizes: splitList(form.sizes),
          colors: splitList(form.colors),
          attributes,
          options,
          variants,
          tags: splitList(form.tags),
          saleLabel: form.saleLabel,
          metaTitle: form.metaTitle,
          metaDescription: form.metaDescription,
          isFeatured: form.isFeatured,
          isActive: form.isActive
        })
      });
      syncForm(response.data?.product ?? null);
      setMessage("Product updated successfully.");
      toast.success("Product updated successfully.");
    } catch (saveError) {
      const saveMessage = saveError instanceof Error ? saveError.message : "Unable to update product";
      setError(saveMessage);
      toast.error(saveMessage);
    } finally {
      setIsSaving(false);
    }
  };

  const deleteProduct = async () => {
    if (!product) return;
    const confirmed = window.confirm(`Delete product "${product.name}"?`);
    if (!confirmed) return;

    setMessage("");
    setError("");
    try {
      await apiFetch(`/api/products/${productId}`, { method: "DELETE" });
      toast.success(`Product "${product.name}" deleted successfully.`);
      router.replace("/products");
    } catch (deleteError) {
      const deleteMessage = deleteError instanceof Error ? deleteError.message : "Unable to delete product";
      setError(deleteMessage);
      toast.error(deleteMessage);
    }
  };

  const previewImage = splitList(form.images)[0] ?? product?.images[0] ?? "";

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto max-w-7xl space-y-8 px-4 py-6">
          {/* Header */}
          <section className="flex flex-col gap-4 rounded-3xl border border-zinc-800 bg-zinc-950 p-6 shadow-xl sm:flex-row sm:items-center sm:justify-between">
            <div>
              <Link href="/products" className="text-sm font-medium text-zinc-400 hover:text-white transition">
                ← Back to products
              </Link>
              <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white">{product?.name ?? "Product Detail"}</h1>
              <p className="mt-1 text-sm text-zinc-400">{product?.sku ?? "Loading product data..."}</p>
            </div>
            {product && (
              <div className="flex flex-wrap gap-3">
                <span className={`rounded-full px-4 py-1.5 text-xs font-semibold ring-1 ${
                  product.isActive 
                    ? "bg-emerald-500/10 text-emerald-400 ring-emerald-500/30" 
                    : "bg-zinc-800 text-zinc-400 ring-zinc-700"
                }`}>
                  {product.isActive ? "Active" : "Inactive"}
                </span>
                {product.isFeatured && (
                  <span className="rounded-full bg-blue-500/10 px-4 py-1.5 text-xs font-semibold text-blue-400 ring-1 ring-blue-500/30">
                    Featured
                  </span>
                )}
              </div>
            )}
          </section>

          {isLoading && (
            <div className="rounded-3xl border border-zinc-800 bg-zinc-950 p-8 text-center text-zinc-400">
              Loading product details...
            </div>
          )}
          
          {error && (
            <div className="rounded-3xl border border-red-900/50 bg-red-950/50 p-5 text-red-400">
              {error}
            </div>
          )}
          
          {message && (
            <div className="rounded-3xl border border-emerald-900/50 bg-emerald-950/50 p-5 text-emerald-400">
              {message}
            </div>
          )}

          {product && (
            <>
              {/* Quick Stats */}
              <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <InfoCard label="Price" value={formatMoney(product.discountPrice ?? product.price)} />
                <InfoCard label="Stock" value={String(product.stock)} />
                <InfoCard label="Category" value={categoryName(product.category)} />
                <InfoCard label="Images" value={String(product.images.length)} />
              </section>

              <section className="grid gap-8 xl:grid-cols-[1fr_0.75fr]">
                {/* Main Form */}
                <form 
                  className="rounded-3xl border border-zinc-800 bg-zinc-950 p-8 shadow-xl" 
                  onSubmit={saveProduct}
                >
                  <h2 className="text-2xl font-semibold text-white">Product Details</h2>
                  
                  <div className="mt-8 grid gap-6 lg:grid-cols-2">
                    <Input label="Product name" value={form.name} onChange={(value) => updateForm("name", value)} />
                    <Input label="Slug" value={form.slug} onChange={(value) => updateForm("slug", slugify(value))} />
                    <label className="block">
                      <span className="mb-2 block text-sm font-medium text-zinc-400">Category</span>
                      <select
                        value={form.category}
                        onChange={(event) => updateForm("category", event.target.value)}
                        className="h-11 w-full rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                      >
                        <option value="">Select category</option>
                        {categories.map((item) => (
                          <option key={item._id} value={item._id}>
                            {item.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <Input label="SKU" value={form.sku} onChange={(value) => updateForm("sku", value)} />
                    <Input label="Price" value={form.price} onChange={(value) => updateForm("price", value)} type="number" />
                    <Input label="Discount price" value={form.discountPrice} onChange={(value) => updateForm("discountPrice", value)} type="number" />
                    <Input label="Stock" value={form.stock} onChange={(value) => updateForm("stock", value)} type="number" />
                    <Input label="Sale label" value={form.saleLabel} onChange={(value) => updateForm("saleLabel", value)} />
                  </div>

                  <div className="mt-6 grid gap-6 lg:grid-cols-2">
                    <Textarea label="Short description" value={form.shortDescription} onChange={(value) => updateForm("shortDescription", value)} />
                    <Textarea label="Description" value={form.description} onChange={(value) => updateForm("description", value)} />
                  </div>

                  <div className="mt-6 grid gap-6 lg:grid-cols-2">
                    <Input label="Image URLs (comma separated)" value={form.images} onChange={(value) => updateForm("images", value)} />
                    <Input label="Sizes (comma separated)" value={form.sizes} onChange={(value) => updateForm("sizes", value)} />
                    <Input label="Colors (comma separated)" value={form.colors} onChange={(value) => updateForm("colors", value)} />
                    <Input label="Tags (comma separated)" value={form.tags} onChange={(value) => updateForm("tags", value)} />
                    <Input label="Meta title" value={form.metaTitle} onChange={(value) => updateForm("metaTitle", value)} />
                    <Input label="Meta description" value={form.metaDescription} onChange={(value) => updateForm("metaDescription", value)} />
                  </div>

                  <div className="mt-8">
                    <ProductAttributesEditor
                      attributes={attributes}
                      options={options}
                      variants={variants}
                      baseSku={form.sku}
                      baseStock={Number(form.stock || 0)}
                      onAttributesChange={setAttributes}
                      onOptionsChange={setOptions}
                      onVariantsChange={setVariants}
                    />
                  </div>

                  <div className="mt-8 flex flex-wrap items-center gap-4">
                    <label className="flex h-11 items-center gap-3 rounded-2xl border border-zinc-700 bg-zinc-900 px-5 text-sm font-medium text-zinc-300 hover:bg-zinc-800 transition">
                      <input type="checkbox" checked={form.isActive} onChange={(event) => updateForm("isActive", event.target.checked)} className="h-4 w-4 accent-emerald-500" />
                      Active
                    </label>
                    <label className="flex h-11 items-center gap-3 rounded-2xl border border-zinc-700 bg-zinc-900 px-5 text-sm font-medium text-zinc-300 hover:bg-zinc-800 transition">
                      <input type="checkbox" checked={form.isFeatured} onChange={(event) => updateForm("isFeatured", event.target.checked)} className="h-4 w-4 accent-emerald-500" />
                      Featured
                    </label>

                    <button 
                      type="submit" 
                      disabled={isSaving} 
                      className="h-11 rounded-2xl bg-emerald-600 px-8 text-sm font-semibold text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-zinc-700 transition"
                    >
                      {isSaving ? "Saving Changes..." : "Save Product"}
                    </button>
                  </div>
                </form>

                {/* Sidebar */}
                <div className="space-y-6">
                  {/* Preview */}
                  <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-8 shadow-xl">
                    <h2 className="text-xl font-semibold text-white">Product Preview</h2>
                    <div className="mt-6 overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900">
                      {previewImage ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={previewImage} alt={product.name} className="aspect-video w-full object-cover" />
                      ) : (
                        <div className="flex aspect-video items-center justify-center text-sm text-zinc-500">No preview image</div>
                      )}
                    </div>
                    <div className="mt-6 space-y-3">
                      <p className="text-lg font-semibold text-white">{product.name}</p>
                      <p className="text-sm text-zinc-400">{product.shortDescription || "No short description available"}</p>
                      <div className="flex flex-wrap gap-2">
                        {product.tags.map((tag) => (
                          <span key={tag} className="rounded-full bg-zinc-900 px-3 py-1 text-xs text-zinc-400 border border-zinc-700">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </section>

                  {/* Delete Section */}
                  <section className="rounded-3xl border border-red-900/30 bg-zinc-950 p-8 shadow-xl">
                    <h2 className="text-xl font-semibold text-red-400">Danger Zone</h2>
                    <p className="mt-3 text-sm text-zinc-400 leading-relaxed">
                      Delete this product permanently. This action cannot be undone and may affect existing orders.
                    </p>
                    <button 
                      type="button" 
                      onClick={deleteProduct} 
                      className="mt-6 w-full rounded-2xl border border-red-900 bg-red-950 py-3.5 text-sm font-semibold text-red-400 hover:bg-red-900 transition"
                    >
                      Delete Product
                    </button>
                  </section>
                </div>
              </section>
            </>
          )}
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

/* ==================== DARK UI COMPONENTS ==================== */

function InfoCard({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-3xl border border-zinc-800 bg-zinc-950 p-6 shadow-xl transition hover:border-zinc-700">
      <p className="text-sm font-medium text-zinc-400">{label}</p>
      <p className="mt-4 text-3xl font-semibold tracking-tight text-white">{value}</p>
    </article>
  );
}

function Input({ label, value, onChange, type = "text" }: { 
  label: string; 
  value: string; 
  onChange: (value: string) => void; 
  type?: string;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-zinc-400">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 w-full rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition"
      />
    </label>
  );
}

function Textarea({ label, value, onChange }: { 
  label: string; 
  value: string; 
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-zinc-400">{label}</span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={4}
        className="w-full resize-y rounded-2xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm text-white outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition"
      />
    </label>
  );
}
