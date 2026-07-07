// "use client";

// import Link from "next/link";
// import { useEffect, useMemo, useState } from "react";
// import type { FormEvent } from "react";
// import { AdminLayout } from "../components/AdminLayout";
// import { AuthGuard } from "../components/AuthGuard";
// import { apiFetch } from "../lib/api";
// import { ProductAttributesEditor } from "./ProductAttributesEditor";
// import type { Category, CategoryListResponse, Product, ProductDetailResponse, ProductListResponse } from "./types";
// import type { ProductAttributeValue, ProductOption, ProductVariant } from "./types";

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
// const categoryName = (category: Product["category"]) => {
//   if (!category) return "No category";
//   return typeof category === "string" ? category : category.name;
// };
// const productFormDefaults = {
//   name: "",
//   slug: "",
//   category: "",
//   price: "0",
//   discountPrice: "",
//   stock: "0",
//   sku: "",
//   shortDescription: "",
//   description: "",
//   images: "",
//   sizes: "",
//   colors: "",
//   tags: "",
//   saleLabel: "",
//   metaTitle: "",
//   metaDescription: "",
//   isFeatured: false,
//   isActive: true
// };

// const defaultAttributes: ProductAttributeValue[] = [];
// const defaultOptions: ProductOption[] = [];
// const defaultVariants: ProductVariant[] = [];

// const isValidUrl = (value: string) => {
//   try {
//     new URL(value);
//     return true;
//   } catch {
//     return false;
//   }
// };

// const validateProductForm = (form: typeof productFormDefaults) => {
//   const price = Number(form.price);
//   const discountPrice = form.discountPrice ? Number(form.discountPrice) : null;
//   const stock = Number(form.stock);
//   const imageUrls = splitList(form.images);

//   if (!form.name.trim()) return "Product name is required.";
//   if (!form.slug.trim() && !form.name.trim()) return "Product slug is required.";
//   if (!form.category) return "Category is required.";
//   if (!form.sku.trim()) return "SKU is required.";
//   if (!Number.isFinite(price) || price < 0) return "Price must be zero or greater.";
//   if (discountPrice !== null && (!Number.isFinite(discountPrice) || discountPrice < 0)) return "Discount price must be zero or greater.";
//   if (discountPrice !== null && discountPrice > price) return "Discount price cannot be greater than price.";
//   if (!Number.isInteger(stock) || stock < 0) return "Stock must be a whole number zero or greater.";
//   if (imageUrls.some((url) => !isValidUrl(url))) return "Every image URL must be a valid URL.";

//   return "";
// };

// export default function ProductsPage() {
//   const [products, setProducts] = useState<Product[]>([]);
//   const [categories, setCategories] = useState<Category[]>([]);
//   const [search, setSearch] = useState("");
//   const [category, setCategory] = useState("");
//   const [isActive, setIsActive] = useState("");
//   const [isFeatured, setIsFeatured] = useState("");
//   const [page, setPage] = useState(1);
//   const [totalPages, setTotalPages] = useState(1);
//   const [isLoading, setIsLoading] = useState(true);
//   const [isCreating, setIsCreating] = useState(false);
//   const [message, setMessage] = useState("");
//   const [error, setError] = useState("");
//   const [totalProducts, setTotalProducts] = useState(0);
//   const [form, setForm] = useState(productFormDefaults);
//   const [attributes, setAttributes] = useState<ProductAttributeValue[]>(defaultAttributes);
//   const [options, setOptions] = useState<ProductOption[]>(defaultOptions);
//   const [variants, setVariants] = useState<ProductVariant[]>(defaultVariants);

//   const query = useMemo(() => {
//     const params = new URLSearchParams({ page: String(page), limit: "10" });
//     if (search.trim()) params.set("search", search.trim());
//     if (category) params.set("category", category);
//     if (isActive) params.set("isActive", isActive);
//     if (isFeatured) params.set("isFeatured", isFeatured);
//     return params.toString();
//   }, [page, search, category, isActive, isFeatured]);

//   const loadProducts = async () => {
//     setIsLoading(true);
//     setError("");
//     try {
//       const response = await apiFetch<ProductListResponse>(`/api/products?${query}`);
//       setProducts(response.data?.items ?? []);
//       setTotalPages(response.data?.pagination.totalPages || 1);
//       setTotalProducts(response.data?.pagination.total ?? 0);
//     } catch (loadError) {
//       setError(loadError instanceof Error ? loadError.message : "Unable to load products");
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
//     void loadProducts();
//   }, [query]);

//   useEffect(() => {
//     void loadCategories();
//   }, []);

//   const updateForm = (field: keyof typeof form, value: string | boolean) => {
//     setForm((current) => {
//       const next = { ...current, [field]: value };
//       if (field === "name" && typeof value === "string" && !current.slug) next.slug = slugify(value);
//       return next;
//     });
//   };

//   const resetForm = () => {
//     setForm(productFormDefaults);
//     setAttributes(defaultAttributes);
//     setOptions(defaultOptions);
//     setVariants(defaultVariants);
//   };

//   const createProduct = async (event: FormEvent<HTMLFormElement>) => {
//     event.preventDefault();
//     setIsCreating(true);
//     setMessage("");
//     setError("");
//     const validationError = validateProductForm(form);
//     if (validationError) {
//       setError(validationError);
//       setIsCreating(false);
//       return;
//     }
//     try {
//       await apiFetch<ProductDetailResponse>("/api/products", {
//         method: "POST",
//         body: JSON.stringify({
//           name: form.name,
//           slug: form.slug || slugify(form.name),
//           category: form.category,
//           price: Number(form.price),
//           discountPrice: form.discountPrice ? Number(form.discountPrice) : null,
//           stock: Number(form.stock),
//           sku: form.sku,
//           shortDescription: form.shortDescription,
//           description: form.description,
//           images: splitList(form.images),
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
//       resetForm();
//       setMessage("Product created successfully.");
//       await loadProducts();
//     } catch (createError) {
//       setError(createError instanceof Error ? createError.message : "Unable to create product");
//     } finally {
//       setIsCreating(false);
//     }
//   };

//   const visibleProducts = products.length;
//   const activeProducts = products.filter((product) => product.isActive).length;
//   const featuredProducts = products.filter((product) => product.isFeatured).length;
//   const totalStock = products.reduce((sum, product) => sum + product.stock, 0);
//   const createImagePreview = splitList(form.images)[0] ?? "";

//   return (
//     <AuthGuard>
//       <AdminLayout>
//         <div className="mx-auto max-w-7xl space-y-6">
//           <section className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
//             <div>
//               <p className="text-sm font-semibold uppercase text-slate-500">Products</p>
//               <h1 className="mt-1 text-2xl font-semibold text-slate-950">Product Management</h1>
//               <p className="mt-1 text-sm text-slate-500">Create products, manage catalog data, pricing, SKU, stock, and visibility.</p>
//             </div>
//             <div className="flex flex-wrap gap-2">
//               <Link href="/products/attributes" className="w-fit rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50">
//                 Product attributes
//               </Link>
//               <Link href="/dashboard" className="w-fit rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50">
//                 Back to dashboard
//               </Link>
//             </div>
//           </section>

//           <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
//             <SummaryCard label="Total products" value={String(totalProducts)} />
//             <SummaryCard label="Active" value={String(activeProducts)} />
//             <SummaryCard label="Featured" value={String(featuredProducts)} />
//             <SummaryCard label="Stock on page" value={String(totalStock)} />
//           </section>

//           <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
//             <div className="flex flex-col gap-1">
//               <h2 className="text-lg font-semibold text-slate-950">Create product</h2>
//               <p className="text-sm text-slate-500">Add the core product first. Inventory can then create stock records from this product.</p>
//             </div>
//             <form className="mt-5 space-y-4" onSubmit={createProduct}>
//               <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_260px]">
//                 <div className="space-y-4">
//                   <div className="grid gap-3 lg:grid-cols-4">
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
//                     <Input label="Initial stock" value={form.stock} onChange={(value) => updateForm("stock", value)} type="number" />
//                     <Input label="Sale label" value={form.saleLabel} onChange={(value) => updateForm("saleLabel", value)} />
//                   </div>
//                   <div className="grid gap-3 lg:grid-cols-2">
//                     <Textarea label="Short description" value={form.shortDescription} onChange={(value) => updateForm("shortDescription", value)} />
//                     <Textarea label="Description" value={form.description} onChange={(value) => updateForm("description", value)} />
//                   </div>
//                   <div className="grid gap-3 lg:grid-cols-3">
//                     <Input label="Image URLs, comma separated" value={form.images} onChange={(value) => updateForm("images", value)} />
//                     <Input label="Sizes, comma separated" value={form.sizes} onChange={(value) => updateForm("sizes", value)} />
//                     <Input label="Colors, comma separated" value={form.colors} onChange={(value) => updateForm("colors", value)} />
//                     <Input label="Tags, comma separated" value={form.tags} onChange={(value) => updateForm("tags", value)} />
//                     <Input label="Meta title" value={form.metaTitle} onChange={(value) => updateForm("metaTitle", value)} />
//                     <Input label="Meta description" value={form.metaDescription} onChange={(value) => updateForm("metaDescription", value)} />
//                   </div>
//                   <ProductAttributesEditor
//                     attributes={attributes}
//                     options={options}
//                     variants={variants}
//                     baseSku={form.sku}
//                     baseStock={Number(form.stock || 0)}
//                     onAttributesChange={setAttributes}
//                     onOptionsChange={setOptions}
//                     onVariantsChange={setVariants}
//                   />
//                 </div>
//                 <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
//                   <p className="text-sm font-semibold text-slate-700">Primary image preview</p>
//                   <div className="mt-3 overflow-hidden rounded-lg border border-slate-200 bg-white">
//                     {createImagePreview ? (
//                       // eslint-disable-next-line @next/next/no-img-element
//                       <img src={createImagePreview} alt="Product preview" className="aspect-square w-full object-cover" />
//                     ) : (
//                       <div className="flex aspect-square items-center justify-center px-4 text-center text-sm font-semibold text-slate-400">Add an image URL to preview it.</div>
//                     )}
//                   </div>
//                   <p className="mt-2 text-xs leading-5 text-slate-500">Use full image URLs. The API rejects invalid URLs before saving.</p>
//                 </div>
//               </div>
//               <div className="flex flex-wrap items-center gap-3">
//                 <label className="flex h-10 items-center gap-2 rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-700">
//                   <input type="checkbox" checked={form.isActive} onChange={(event) => updateForm("isActive", event.target.checked)} className="h-4 w-4 rounded border-slate-300" />
//                   Active
//                 </label>
//                 <label className="flex h-10 items-center gap-2 rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-700">
//                   <input type="checkbox" checked={form.isFeatured} onChange={(event) => updateForm("isFeatured", event.target.checked)} className="h-4 w-4 rounded border-slate-300" />
//                   Featured
//                 </label>
//                 <button type="submit" disabled={isCreating || !form.category} className="h-10 rounded-lg bg-slate-950 px-4 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400">
//                   {isCreating ? "Creating..." : "Create product"}
//                 </button>
//               </div>
//             </form>
//           </section>

//           {message ? <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-700">{message}</div> : null}
//           {error ? <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">{error}</div> : null}

//           <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
//             <div className="grid gap-3 border-b border-slate-200 p-4 md:grid-cols-[1fr_190px_160px_170px]">
//               <input
//                 value={search}
//                 onChange={(event) => {
//                   setSearch(event.target.value);
//                   setPage(1);
//                 }}
//                 placeholder="Search product, slug, SKU, tag"
//                 className="h-10 rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
//               />
//               <select
//                 value={category}
//                 onChange={(event) => {
//                   setCategory(event.target.value);
//                   setPage(1);
//                 }}
//                 className="h-10 rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
//               >
//                 <option value="">All categories</option>
//                 {categories.map((item) => (
//                   <option key={item._id} value={item._id}>
//                     {item.name}
//                   </option>
//                 ))}
//               </select>
//               <select
//                 value={isActive}
//                 onChange={(event) => {
//                   setIsActive(event.target.value);
//                   setPage(1);
//                 }}
//                 className="h-10 rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
//               >
//                 <option value="">All status</option>
//                 <option value="true">Active</option>
//                 <option value="false">Inactive</option>
//               </select>
//               <select
//                 value={isFeatured}
//                 onChange={(event) => {
//                   setIsFeatured(event.target.value);
//                   setPage(1);
//                 }}
//                 className="h-10 rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
//               >
//                 <option value="">All featured</option>
//                 <option value="true">Featured</option>
//                 <option value="false">Not featured</option>
//               </select>
//             </div>

//             <div className="overflow-x-auto">
//               <table className="min-w-full text-left text-sm">
//                 <thead className="bg-slate-50 text-xs uppercase text-slate-500">
//                   <tr>
//                     <th className="px-4 py-3 font-semibold">Product</th>
//                     <th className="px-4 py-3 font-semibold">Category</th>
//                     <th className="px-4 py-3 font-semibold">Price</th>
//                     <th className="px-4 py-3 font-semibold">Stock</th>
//                     <th className="px-4 py-3 font-semibold">Status</th>
//                     <th className="px-4 py-3 font-semibold">Action</th>
//                   </tr>
//                 </thead>
//                 <tbody className="divide-y divide-slate-100">
//                   {isLoading ? (
//                     <tr>
//                       <td className="px-4 py-8 text-center text-slate-500" colSpan={6}>
//                         Loading products...
//                       </td>
//                     </tr>
//                   ) : products.length ? (
//                     products.map((product) => (
//                       <tr key={product._id} className="hover:bg-slate-50">
//                         <td className="px-4 py-4">
//                           <p className="font-semibold text-slate-950">{product.name}</p>
//                           <p className="mt-1 text-slate-500">{product.sku} | {product.slug}</p>
//                         </td>
//                         <td className="px-4 py-4 font-medium text-slate-700">{categoryName(product.category)}</td>
//                         <td className="px-4 py-4">
//                           <p className="font-semibold text-slate-950">{formatMoney(product.discountPrice ?? product.price)}</p>
//                           {product.discountPrice !== null ? <p className="mt-1 text-xs text-slate-400 line-through">{formatMoney(product.price)}</p> : null}
//                         </td>
//                         <td className="px-4 py-4 font-medium text-slate-700">{product.stock}</td>
//                         <td className="px-4 py-4">
//                           <div className="flex flex-wrap gap-1.5">
//                             <span className={`rounded-full px-2.5 py-1 text-xs font-bold ring-1 ${product.isActive ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-slate-100 text-slate-700 ring-slate-200"}`}>
//                               {product.isActive ? "Active" : "Inactive"}
//                             </span>
//                             {product.isFeatured ? <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700 ring-1 ring-blue-200">Featured</span> : null}
//                           </div>
//                         </td>
//                         <td className="px-4 py-4">
//                           <Link href={`/products/${product._id}`} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
//                             View
//                           </Link>
//                         </td>
//                       </tr>
//                     ))
//                   ) : (
//                     <tr>
//                       <td className="px-4 py-8 text-center text-slate-500" colSpan={6}>
//                         No products found.
//                       </td>
//                     </tr>
//                   )}
//                 </tbody>
//               </table>
//             </div>

//             <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3">
//               <p className="text-sm text-slate-500">
//                 Page {page} of {totalPages}. Showing {visibleProducts} of {totalProducts}.
//               </p>
//               <div className="flex gap-2">
//                 <button type="button" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-50">
//                   Previous
//                 </button>
//                 <button type="button" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-50">
//                   Next
//                 </button>
//               </div>
//             </div>
//           </section>
//         </div>
//       </AdminLayout>
//     </AuthGuard>
//   );
// }

// function SummaryCard({ label, value }: { label: string; value: string }) {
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


// obove original--// 


"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { useAdminToast } from "../components/AdminToast";
import { AuthGuard } from "../components/AuthGuard";
import { apiFetch } from "../lib/api";
import { ProductAttributesEditor } from "./ProductAttributesEditor";
import type { Category, CategoryListResponse, Product, ProductDetailResponse, ProductListResponse } from "./types";
import type { ProductAttributeValue, ProductOption, ProductVariant } from "./types";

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
const categoryName = (category: Product["category"]) => {
  if (!category) return "No category";
  return typeof category === "string" ? category : category.name;
};
const productFormDefaults = {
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
};

const defaultAttributes: ProductAttributeValue[] = [];
const defaultOptions: ProductOption[] = [];
const defaultVariants: ProductVariant[] = [];

const isValidUrl = (value: string) => {
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
};

const validateProductForm = (form: typeof productFormDefaults) => {
  const price = Number(form.price);
  const discountPrice = form.discountPrice ? Number(form.discountPrice) : null;
  const stock = Number(form.stock);
  const imageUrls = splitList(form.images);

  if (!form.name.trim()) return "Product name is required.";
  if (!form.slug.trim() && !form.name.trim()) return "Product slug is required.";
  if (!form.category) return "Category is required.";
  if (!form.sku.trim()) return "SKU is required.";
  if (!Number.isFinite(price) || price < 0) return "Price must be zero or greater.";
  if (discountPrice !== null && (!Number.isFinite(discountPrice) || discountPrice < 0)) return "Discount price must be zero or greater.";
  if (discountPrice !== null && discountPrice > price) return "Discount price cannot be greater than price.";
  if (!Number.isInteger(stock) || stock < 0) return "Stock must be a whole number zero or greater.";
  if (imageUrls.some((url) => !isValidUrl(url))) return "Every image URL must be a valid URL.";

  return "";
};

export default function ProductsPage() {
  const toast = useAdminToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [isActive, setIsActive] = useState("");
  const [isFeatured, setIsFeatured] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [totalProducts, setTotalProducts] = useState(0);
  const [deletingProductId, setDeletingProductId] = useState("");
  const [form, setForm] = useState(productFormDefaults);
  const [attributes, setAttributes] = useState<ProductAttributeValue[]>(defaultAttributes);
  const [options, setOptions] = useState<ProductOption[]>(defaultOptions);
  const [variants, setVariants] = useState<ProductVariant[]>(defaultVariants);

  const query = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), limit: "10" });
    if (search.trim()) params.set("search", search.trim());
    if (category) params.set("category", category);
    if (isActive) params.set("isActive", isActive);
    if (isFeatured) params.set("isFeatured", isFeatured);
    return params.toString();
  }, [page, search, category, isActive, isFeatured]);

  const loadProducts = async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await apiFetch<ProductListResponse>(`/api/products?${query}`);
      setProducts(response.data?.items ?? []);
      setTotalPages(response.data?.pagination.totalPages || 1);
      setTotalProducts(response.data?.pagination.total ?? 0);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load products");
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
    void loadProducts();
  }, [query]);

  useEffect(() => {
    void loadCategories();
  }, []);

  const updateForm = (field: keyof typeof form, value: string | boolean) => {
    setForm((current) => {
      const next = { ...current, [field]: value };
      if (field === "name" && typeof value === "string" && !current.slug) next.slug = slugify(value);
      return next;
    });
  };

  const resetForm = () => {
    setForm(productFormDefaults);
    setAttributes(defaultAttributes);
    setOptions(defaultOptions);
    setVariants(defaultVariants);
  };

  const createProduct = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsCreating(true);
    setMessage("");
    setError("");
    const validationError = validateProductForm(form);
    if (validationError) {
      setError(validationError);
      toast.error(validationError);
      setIsCreating(false);
      return;
    }
    try {
      await apiFetch<ProductDetailResponse>("/api/products", {
        method: "POST",
        body: JSON.stringify({
          name: form.name,
          slug: form.slug || slugify(form.name),
          category: form.category,
          price: Number(form.price),
          discountPrice: form.discountPrice ? Number(form.discountPrice) : null,
          stock: Number(form.stock),
          sku: form.sku,
          shortDescription: form.shortDescription,
          description: form.description,
          images: splitList(form.images),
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
      resetForm();
      setMessage("Product created successfully.");
      toast.success("Product created successfully.");
      await loadProducts();
    } catch (createError) {
      const createMessage = createError instanceof Error ? createError.message : "Unable to create product";
      setError(createMessage);
      toast.error(createMessage);
    } finally {
      setIsCreating(false);
    }
  };

  const deleteProduct = async (product: Product) => {
    const confirmed = window.confirm(`Delete product "${product.name}" permanently? This cannot be undone.`);
    if (!confirmed) return;

    setDeletingProductId(product._id);
    setMessage("");
    setError("");

    try {
      await apiFetch(`/api/products/${product._id}`, { method: "DELETE" });
      setMessage(`Product "${product.name}" deleted successfully.`);

      if (products.length === 1 && page > 1) {
        setPage((currentPage) => Math.max(1, currentPage - 1));
      } else {
        await loadProducts();
      }
      toast.success(`Product "${product.name}" deleted successfully.`);
    } catch (deleteError) {
      const deleteMessage = deleteError instanceof Error ? deleteError.message : "Unable to delete product";
      setError(deleteMessage);
      toast.error(deleteMessage);
    } finally {
      setDeletingProductId("");
    }
  };

  const visibleProducts = products.length;
  const activeProducts = products.filter((product) => product.isActive).length;
  const featuredProducts = products.filter((product) => product.isFeatured).length;
  const totalStock = products.reduce((sum, product) => sum + product.stock, 0);
  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-[1800px] space-y-6 px-4 py-6 sm:space-y-8 sm:px-6 sm:py-8">
          {/* Header */}
          <section className="flex flex-col gap-5 rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl sm:p-6 xl:flex-row xl:items-center xl:justify-between">
            <div className="min-w-0">
              <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">Catalog</p>
              <h1 className="font-admin-heading mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Product Management</h1>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">Create products, manage catalog data, pricing, SKU, stock, and visibility.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/products/attributes" className="inline-flex h-11 items-center border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800">
                Product Attributes
              </Link>
              <Link href="/dashboard" className="inline-flex h-11 items-center border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800">
                Back to Dashboard
              </Link>
            </div>
          </section>

          {/* Summary Cards */}
          <section className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-4">
            <SummaryCard label="Total products" value={String(totalProducts)} />
            <SummaryCard label="Active" value={String(activeProducts)} />
            <SummaryCard label="Featured" value={String(featuredProducts)} />
            <SummaryCard label="Stock on page" value={String(totalStock)} />
          </section>


          {message && <div className="rounded-3xl border border-emerald-900/50 bg-emerald-950/50 p-5 text-emerald-400">{message}</div>}
          {error && <div className="rounded-3xl border border-red-900/50 bg-red-950/50 p-5 text-red-400">{error}</div>}

{/* ==================== BEAUTIFUL FULL-GRID PRODUCT TABLE ==================== */}
<section className="rounded-xl border border-zinc-800 bg-zinc-950 shadow-2xl overflow-hidden">

  {/* Top Header */}
  <div className="flex flex-col gap-4 border-b border-zinc-800 bg-zinc-900 px-5 py-5 lg:flex-row lg:items-center lg:justify-between">
    <div className="min-w-0">
      <h2 className="font-admin-heading text-2xl font-semibold tracking-tight text-white">All Products</h2>
      <p className="mt-1 text-sm text-zinc-400">Complete catalog management</p>
    </div>
    <div className="flex flex-wrap gap-3">
      <Link 
        href="#create-product" 
        className="inline-flex h-11 items-center gap-2 bg-emerald-600 px-5 text-sm font-semibold text-white transition hover:bg-emerald-500"
      >
        + Add New Product
      </Link>
      <Link 
        href="/products/attributes" 
        className="inline-flex h-11 items-center border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-800"
      >
        Attributes
      </Link>
    </div>
  </div>

  {/* Filters */}
  <div className="grid gap-3 border-b border-zinc-800 p-4 sm:p-5 xl:grid-cols-[minmax(240px,1fr)_210px_170px_170px]">
    <input
      value={search}
      onChange={(event) => { setSearch(event.target.value); setPage(1); }}
      placeholder="Search by name, SKU, slug or tag..."
      className="h-11 min-w-0 border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30"
    />
    <select
      value={category}
      onChange={(event) => { setCategory(event.target.value); setPage(1); }}
      className="h-11 min-w-0 border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30"
    >
      <option value="">All Categories</option>
      {categories.map((item) => (
        <option key={item._id} value={item._id}>{item.name}</option>
      ))}
    </select>
    <select
      value={isActive}
      onChange={(event) => { setIsActive(event.target.value); setPage(1); }}
      className="h-11 min-w-0 border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30"
    >
      <option value="">All Status</option>
      <option value="true">Active Only</option>
      <option value="false">Inactive Only</option>
    </select>
    <select
      value={isFeatured}
      onChange={(event) => { setIsFeatured(event.target.value); setPage(1); }}
      className="h-11 min-w-0 border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30"
    >
      <option value="">All Featured</option>
      <option value="true">Featured Only</option>
      <option value="false">Not Featured</option>
    </select>
  </div>

  {/* Full Grid Table */}
  <div className="overflow-x-auto">
    <table className="min-w-[980px] border-collapse text-sm">
      <thead className="bg-zinc-900 text-xs uppercase tracking-[0.16em]">
        <tr className="border-b-2 border-zinc-700">
          <th className="border-r border-zinc-700 px-5 py-4 text-left font-semibold text-zinc-200">Product</th>
          <th className="border-r border-zinc-700 px-5 py-4 text-center font-semibold text-zinc-200">Category</th>
          <th className="border-r border-zinc-700 px-5 py-4 text-center font-semibold text-zinc-200">Price</th>
          <th className="border-r border-zinc-700 px-5 py-4 text-center font-semibold text-zinc-200">Stock</th>
          <th className="border-r border-zinc-700 px-5 py-4 text-center font-semibold text-zinc-200">Status</th>
          <th className="px-5 py-4 text-center font-semibold text-zinc-200">Actions</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-zinc-800 text-center">
        {isLoading ? (
          <tr>
            <td colSpan={6} className="px-5 py-20 text-center text-zinc-400">Loading products...</td>
          </tr>
        ) : products.length > 0 ? (
          products.map((product) => (
            <tr key={product._id} className="group text-sm transition-all duration-200 hover:bg-zinc-900/70">
              <td className="border-r border-zinc-800 px-5 py-5 text-left">
                <div className="max-w-[320px] truncate font-semibold text-white" title={product.name}>{product.name}</div>
                <div className="text-xs text-zinc-500 mt-1 font-mono">{product.sku}</div>
              </td>
              <td className="border-r border-zinc-800 px-5 py-5 text-zinc-300">{categoryName(product.category)}</td>
              <td className="border-r border-zinc-800 px-5 py-5">
                <div className="font-semibold text-white">{formatMoney(product.discountPrice ?? product.price)}</div>
                {product.discountPrice && (
                  <div className="text-xs text-zinc-500 line-through">{formatMoney(product.price)}</div>
                )}
              </td>
              <td className="border-r border-zinc-800 px-5 py-5 font-semibold text-emerald-400">{product.stock}</td>
              <td className="border-r border-zinc-800 px-5 py-5">
                <div className="flex flex-wrap justify-center gap-2">
                  <span className={`inline-flex border px-3 py-2 text-[11px] font-semibold ${
                    product.isActive 
                      ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-400" 
                      : "border-red-500/50 bg-red-500/10 text-red-400"
                  }`}>
                    {product.isActive ? "ACTIVE" : "INACTIVE"}
                  </span>
                  {product.isFeatured && (
                    <span className="inline-flex border border-blue-500/50 bg-blue-500/10 px-3 py-2 text-[11px] font-semibold text-blue-400">
                      FEATURED
                    </span>
                  )}
                </div>
              </td>
              <td className="px-5 py-5">
                <div className="flex flex-wrap justify-center gap-2">
                <Link 
                  href={`/products/${product._id}`} 
                  className="inline-flex h-10 items-center border border-zinc-600 bg-zinc-900 px-4 text-sm font-semibold text-white transition hover:border-white hover:bg-zinc-800"
                >
                  Edit
                </Link>
                <button
                  type="button"
                  disabled={deletingProductId === product._id}
                  onClick={() => void deleteProduct(product)}
                  className="inline-flex h-10 items-center border border-red-500/50 bg-red-500/10 px-4 text-sm font-semibold text-red-300 transition hover:border-red-400 hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {deletingProductId === product._id ? "Deleting..." : "Delete"}
                </button>
                </div>
              </td>
            </tr>
          ))
        ) : (
          <tr>
            <td colSpan={6} className="px-5 py-20 text-center text-zinc-400">No products found</td>
          </tr>
        )}
      </tbody>
    </table>
  </div>

  {/* Pagination */}
  <div className="flex flex-col gap-4 border-t border-zinc-800 px-5 py-5 text-sm sm:flex-row sm:items-center sm:justify-between">
    <p className="text-zinc-400">
      Page {page} of {totalPages} - Showing {visibleProducts} of {totalProducts} products
    </p>
    <div className="flex gap-3">
      <button 
        disabled={page <= 1}
        onClick={() => setPage(p => Math.max(1, p - 1))}
        className="h-10 border border-zinc-700 px-5 font-medium text-zinc-300 transition hover:bg-zinc-900 disabled:opacity-50"
      >
        Previous
      </button>
      <button 
        disabled={page >= totalPages}
        onClick={() => setPage(p => p + 1)}
        className="h-10 border border-zinc-700 px-5 font-medium text-zinc-300 transition hover:bg-zinc-900 disabled:opacity-50"
      >
        Next
      </button>
    </div>
  </div>
</section>

{/* ==================== PROFESSIONAL CREATE PRODUCT FORM ==================== */}
<section id="create-product" className="scroll-mt-24 rounded-xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl sm:p-6 xl:p-8">

  <div className="mb-8">
    <h2 className="font-admin-heading text-2xl font-semibold text-white sm:text-3xl">Create New Product</h2>
    <p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">Fill the basic information below. Variants and advanced settings can be added later.</p>
  </div>

  <form className="space-y-10" onSubmit={createProduct}>

    {/* Basic Information */}
    <div>
      <p className="mb-5 text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">Basic Information</p>
      <div className="grid gap-6  lg:grid-cols-2">
        <Input   label="Product Name" value={form.name} onChange={(value) => updateForm("name", value)} />
        <Input label="Slug" value={form.slug} onChange={(value) => updateForm("slug", slugify(value))} />
      </div>

      <div className="grid gap-6 mt-6 lg:grid-cols-3">
        <label className="block">
          <span className="mb-2 block text-sm font-medium text-zinc-400">Category</span>
          <select
            value={form.category}
            onChange={(event) => updateForm("category", event.target.value)}
            className="h-12 w-full border border-zinc-700 bg-zinc-900 px-5 text-base text-white outline-none focus:border-emerald-500"
          >
            <option value="">Select Category</option>
            {categories.map((item) => (
              <option key={item._id} value={item._id}>{item.name}</option>
            ))}
          </select>
        </label>
        <Input label="SKU" value={form.sku} onChange={(value) => updateForm("sku", value)} />
        <Input label="Sale Label" value={form.saleLabel} onChange={(value) => updateForm("saleLabel", value)} />
      </div>
    </div>

    {/* Pricing & Stock */}
    <div>
      <p className="uppercase text-xs tracking-widest text-zinc-500 mb-6">Pricing & Stock</p>
      <div className="grid gap-6 lg:grid-cols-3">
        <Input label="Regular Price (PKR)" value={form.price} onChange={(value) => updateForm("price", value)} type="number" />
        <Input label="Discount Price (PKR)" value={form.discountPrice} onChange={(value) => updateForm("discountPrice", value)} type="number" />
        <Input label="Initial Stock Quantity" value={form.stock} onChange={(value) => updateForm("stock", value)} type="number" />
      </div>
    </div>

    {/* Descriptions */}
    <div className="grid gap-6 lg:grid-cols-2">
      <Textarea label="Short Description" value={form.shortDescription} onChange={(value) => updateForm("shortDescription", value)} />
      <Textarea label="Full Description" value={form.description} onChange={(value) => updateForm("description", value)} />
    </div>

    {/* Media & SEO */}
    <div>
      <p className="uppercase text-xs tracking-widest text-zinc-500 mb-6">Media & SEO</p>
      <div className="grid gap-6 lg:grid-cols-2">
        <Input label="Image URLs (comma separated)" value={form.images} onChange={(value) => updateForm("images", value)} />
        <Input label="Meta Title" value={form.metaTitle} onChange={(value) => updateForm("metaTitle", value)} />
      </div>
      <div className="grid gap-6 mt-6 lg:grid-cols-3">
        <Input label="Sizes (comma separated)" value={form.sizes} onChange={(value) => updateForm("sizes", value)} />
        <Input label="Colors (comma separated)" value={form.colors} onChange={(value) => updateForm("colors", value)} />
        <Input label="Tags (comma separated)" value={form.tags} onChange={(value) => updateForm("tags", value)} />
      </div>
      <Input label="Meta Description" value={form.metaDescription} onChange={(value) => updateForm("metaDescription", value)} className="mt-6" />
    </div>

    {/* Attributes */}
    <div>
      <p className="uppercase text-xs tracking-widest text-zinc-500 mb-6">Attributes & Variants</p>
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

    {/* Visibility */}
    <div className="border border-zinc-800 rounded-3xl p-8">
      <p className="uppercase text-xs tracking-widest text-zinc-500 mb-6">Visibility Settings</p>
      <div className="flex flex-wrap gap-8">
        <label className="flex items-center gap-4 cursor-pointer">
          <input 
            type="checkbox" 
            checked={form.isActive} 
            onChange={(e) => updateForm("isActive", e.target.checked)} 
            className="h-5 w-5 accent-emerald-500"
          />
          <div>
            <p className="font-medium text-white">Active</p>
            <p className="text-sm text-zinc-400">Product is visible in the store</p>
          </div>
        </label>

        <label className="flex items-center gap-4 cursor-pointer">
          <input 
            type="checkbox" 
            checked={form.isFeatured} 
            onChange={(e) => updateForm("isFeatured", e.target.checked)} 
            className="h-5 w-5 accent-emerald-500"
          />
          <div>
            <p className="font-medium text-white">Featured Product</p>
            <p className="text-sm text-zinc-400">Show on homepage and featured sections</p>
          </div>
        </label>
      </div>
    </div>

    {/* Submit */}
    <div className="pt-4">
      <button
        type="submit"
        disabled={isCreating || !form.category}
        className="w-full sm:w-auto px-12 py-4 bg-emerald-600 hover:bg-emerald-500 disabled:bg-zinc-700 text-white font-semibold text-base transition"
      >
        {isCreating ? "Creating Product..." : "Create Product"}
      </button>
    </div>
  </form>
</section>

        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

/* ==================== DARK THEME COMPONENTS ==================== */

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl transition hover:border-zinc-700 sm:p-6">
      <p className="text-sm font-medium text-zinc-300">{label}</p>
      <p className="font-admin-mono mt-4 text-3xl font-semibold tracking-tight text-white">{value}</p>
    </article>
  );
}

function Input({ label, value, onChange, type = "text", className = "" }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-12 w-full rounded-md border border-zinc-700 bg-zinc-900 px-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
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
        className="w-full resize-y rounded-md border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
      />
    </label>
  );
}
