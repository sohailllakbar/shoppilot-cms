"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { AuthGuard } from "../components/AuthGuard";
import { ImageUploadField } from "../components/ImageUploadField";
import { apiFetch } from "../lib/api";
import type { Banner, BannerDetailResponse, BannerListResponse, BannerPosition, BannerType } from "./types";
import { ask } from "../components/AskWindow";
import { toStoreDay } from "../lib/storeDay";
import { useStoreSettings } from "../lib/useMoney";

const bannerTypes: BannerType[] = ["hero", "promotional", "sale", "category", "announcement", "cta"];
const bannerPositions: BannerPosition[] = [
  "homepage_hero",
  "homepage_top",
  "homepage_middle",
  "homepage_bottom",
  "category_page",
  "product_page",
  "global_top",
  "global_bottom"
];

const emptyForm = {
  title: "",
  subtitle: "",
  description: "",
  image: "",
  mobileImage: "",
  buttonText: "",
  buttonLink: "",
  secondaryButtonText: "",
  secondaryButtonLink: "",
  type: "hero" as BannerType,
  position: "homepage_hero" as BannerPosition,
  page: "",
  linkedProduct: "",
  linkedCategory: "",
  isActive: true,
  sortOrder: "0",
  startDate: "",
  endDate: "",
  textColor: "#ffffff",
  backgroundColor: "#111827",
  overlayColor: "#000000",
  overlayOpacity: "0.3"
};

type BannerForm = typeof emptyForm;

const formatLabel = (value: string) => value.replaceAll("_", " ");
const formatDate = (value: string | null) => (value ? new Intl.DateTimeFormat("en-PK", { dateStyle: "medium" }).format(new Date(value)) : "No limit");
const relationId = (value: Banner["linkedProduct"] | Banner["linkedCategory"]) => (typeof value === "string" ? value : value?._id ?? "");
const relationName = (value: Banner["linkedProduct"] | Banner["linkedCategory"]) => (typeof value === "string" ? value : value?.name ?? "");
const bannerState = (banner: Banner) => {
  const now = Date.now();
  if (!banner.isActive) return "inactive";
  if (banner.startDate && new Date(banner.startDate).getTime() > now) return "scheduled";
  if (banner.endDate && new Date(banner.endDate).getTime() < now) return "expired";
  return "active";
};
const statusStyle = (status: string) => {
  if (status === "active") return "border-emerald-500/30 bg-emerald-500/10 text-emerald-300";
  if (status === "scheduled") return "border-sky-500/30 bg-sky-500/10 text-sky-300";
  if (status === "expired") return "border-red-500/30 bg-red-500/10 text-red-300";
  return "border-zinc-700 bg-zinc-900 text-zinc-500";
};

const formFromBanner = (banner: Banner, timeZone?: string): BannerForm => ({
  title: banner.title,
  subtitle: banner.subtitle,
  description: banner.description,
  image: banner.image,
  mobileImage: banner.mobileImage,
  buttonText: banner.buttonText,
  buttonLink: banner.buttonLink,
  secondaryButtonText: banner.secondaryButtonText,
  secondaryButtonLink: banner.secondaryButtonLink,
  type: banner.type,
  position: banner.position,
  page: banner.page,
  linkedProduct: relationId(banner.linkedProduct),
  linkedCategory: relationId(banner.linkedCategory),
  isActive: banner.isActive,
  sortOrder: String(banner.sortOrder),
  startDate: toStoreDay(banner.startDate, timeZone),
  endDate: toStoreDay(banner.endDate, timeZone),
  textColor: banner.textColor,
  backgroundColor: banner.backgroundColor,
  overlayColor: banner.overlayColor,
  overlayOpacity: String(banner.overlayOpacity)
});

const payloadFromForm = (form: BannerForm) => ({
  title: form.title,
  subtitle: form.subtitle,
  description: form.description,
  image: form.image,
  mobileImage: form.mobileImage,
  buttonText: form.buttonText,
  buttonLink: form.buttonLink,
  secondaryButtonText: form.secondaryButtonText,
  secondaryButtonLink: form.secondaryButtonLink,
  type: form.type,
  position: form.position,
  page: form.page,
  linkedProduct: form.linkedProduct || null,
  linkedCategory: form.linkedCategory || null,
  isActive: form.isActive,
  sortOrder: Number(form.sortOrder),
  startDate: form.startDate || null,
  endDate: form.endDate || null,
  textColor: form.textColor,
  backgroundColor: form.backgroundColor,
  overlayColor: form.overlayColor,
  overlayOpacity: Number(form.overlayOpacity)
});

export default function BannersPage() {
  const store = useStoreSettings();
  const [banners, setBanners] = useState<Banner[]>([]);
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [position, setPosition] = useState("");
  const [isActive, setIsActive] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalBanners, setTotalBanners] = useState(0);
  const [form, setForm] = useState<BannerForm>(emptyForm);
  const [editForm, setEditForm] = useState<BannerForm>(emptyForm);
  const [editingId, setEditingId] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [imageUploadCount, setImageUploadCount] = useState(0);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const isImageUploading = imageUploadCount > 0;

  const query = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), limit: "10", sortBy: "sortOrder", sortOrder: "asc" });
    if (search.trim()) params.set("search", search.trim());
    if (type) params.set("type", type);
    if (position) params.set("position", position);
    if (isActive) params.set("isActive", isActive);
    return params.toString();
  }, [page, search, type, position, isActive]);

  const loadBanners = async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await apiFetch<BannerListResponse>(`/api/banners?${query}`);
      setBanners(response.data?.banners ?? []);
      setTotalPages(response.data?.pagination.totalPages || 1);
      setTotalBanners(response.data?.pagination.total ?? 0);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load banners");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadBanners();
  }, [query]);

  const updateForm = (field: keyof BannerForm, value: string | boolean) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const updateEditForm = (field: keyof BannerForm, value: string | boolean) => {
    setEditForm((current) => ({ ...current, [field]: value }));
  };

  const updateImageUploadState = (isUploading: boolean) => {
    setImageUploadCount((current) => Math.max(0, current + (isUploading ? 1 : -1)));
  };

  const createBanner = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isImageUploading) {
      setMessage("");
      setError("Please wait for the image upload to finish before saving the banner.");
      return;
    }
    setIsCreating(true);
    setMessage("");
    setError("");
    try {
      await apiFetch<BannerDetailResponse>("/api/banners", {
        method: "POST",
        body: JSON.stringify(payloadFromForm(form))
      });
      setForm(emptyForm);
      setMessage("Banner created successfully.");
      await loadBanners();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Unable to create banner");
    } finally {
      setIsCreating(false);
    }
  };

  const beginEdit = (banner: Banner) => {
    setEditingId(banner._id);
    setMessage("");
    setError("");
    setEditForm(formFromBanner(banner, store?.timezone));
  };

  const saveBanner = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingId) return;
    if (isImageUploading) {
      setMessage("");
      setError("Please wait for the image upload to finish before saving the banner.");
      return;
    }

    setIsSaving(true);
    setMessage("");
    setError("");
    try {
      await apiFetch<BannerDetailResponse>(`/api/banners/${editingId}`, {
        method: "PATCH",
        body: JSON.stringify(payloadFromForm(editForm))
      });
      setEditingId("");
      setMessage("Banner updated successfully.");
      await loadBanners();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to update banner");
    } finally {
      setIsSaving(false);
    }
  };

  const updateBannerStatus = async (banner: Banner) => {
    setMessage("");
    setError("");
    try {
      await apiFetch<BannerDetailResponse>(`/api/banners/${banner._id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !banner.isActive })
      });
      setMessage(`Banner ${banner.isActive ? "deactivated" : "activated"}.`);
      await loadBanners();
    } catch (statusError) {
      setError(statusError instanceof Error ? statusError.message : "Unable to update banner status");
    }
  };

  const deleteBanner = async (banner: Banner) => {
    if (!(await ask({ title: `Delete the banner "${banner.title}"?`, text: "It is gone from your store at once, and you cannot undo this. To hide it for some time, switch it off instead.", yes: "Delete", danger: true }))) return;

    setDeletingId(banner._id);
    setMessage("");
    setError("");
    try {
      await apiFetch(`/api/banners/${banner._id}`, { method: "DELETE" });
      setMessage("Banner deleted successfully.");
      if (banners.length === 1 && page > 1) {
        setPage((value) => Math.max(1, value - 1));
      } else {
        await loadBanners();
      }
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete banner");
    } finally {
      setDeletingId("");
    }
  };

  const activeOnPage = banners.filter((banner) => bannerState(banner) === "active").length;
  const scheduledOnPage = banners.filter((banner) => bannerState(banner) === "scheduled").length;
  const heroOnPage = banners.filter((banner) => banner.type === "hero").length;

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto max-w-[1800px] space-y-5 px-3 py-5 pb-24 sm:px-4 lg:px-5">
          <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.16),transparent_34%),linear-gradient(135deg,#09090b_0%,#18181b_100%)] shadow-2xl">
            <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.22em] text-emerald-400">CMS · Banners</p>
              <h1 className="font-admin-heading mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Banner Management</h1>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">Manage homepage, global, product, and category promotional banners.</p>
            </div>
            <Link href="/dashboard" className="inline-flex h-11 w-full items-center justify-center rounded-2xl border border-zinc-700 bg-zinc-900/80 px-4 text-sm font-semibold text-zinc-100 transition hover:border-zinc-500 hover:bg-zinc-800 sm:w-auto">
              Back to dashboard
            </Link>
            </div>
          </section>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard label="Total banners" value={String(totalBanners)} />
            <SummaryCard label="Active on page" value={String(activeOnPage)} />
            <SummaryCard label="Scheduled on page" value={String(scheduledOnPage)} />
            <SummaryCard label="Hero on page" value={String(heroOnPage)} />
          </section>

          <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl sm:p-6">
            <div>
              <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">Step 1</p>
              <h2 className="font-admin-heading mt-1 text-xl font-semibold text-white">Create banner</h2>
              <p className="mt-1 text-sm leading-6 text-zinc-400">Add client-facing promotional artwork with placement and schedule controls.</p>
            </div>
            <form className="mt-5 space-y-4" onSubmit={createBanner}>
              <BannerFields form={form} onChange={updateForm} onUploadingChange={updateImageUploadState} />
              <div className="grid gap-3 sm:flex sm:flex-wrap sm:items-center">
                <Checkbox label="Active" checked={form.isActive} onChange={(value) => updateForm("isActive", value)} />
                <button type="submit" disabled={isCreating || isImageUploading} className="h-11 rounded-2xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500">
                  {isImageUploading ? "Uploading image..." : isCreating ? "Creating..." : "Create banner"}
                </button>
              </div>
            </form>
          </section>

          {message ? <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm font-semibold text-emerald-300">{message}</div> : null}
          {error ? <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm font-semibold text-red-300">{error}</div> : null}

          <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-xl">
            <div className="grid gap-3 border-b border-zinc-800 bg-zinc-900/70 p-4 md:grid-cols-[1fr_170px_210px_150px]">
              <input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search title, subtitle, description"
                className="h-11 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-emerald-500"
              />
              <Select value={type} onChange={(value) => setType(value)} options={bannerTypes} label="All types" />
              <Select value={position} onChange={(value) => setPosition(value)} options={bannerPositions} label="All positions" />
              <select
                value={isActive}
                onChange={(event) => {
                  setIsActive(event.target.value);
                  setPage(1);
                }}
                className="h-11 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm text-white outline-none focus:border-emerald-500"
              >
                <option value="">All status</option>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </div>

            <div className="hidden overflow-x-auto xl:block">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-zinc-900 text-xs uppercase text-zinc-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Banner</th>
                    <th className="px-4 py-3 font-semibold">Placement</th>
                    <th className="px-4 py-3 font-semibold">Schedule</th>
                    <th className="px-4 py-3 font-semibold">Linked</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {isLoading ? (
                    <tr>
                      <td className="px-4 py-8 text-center text-zinc-500" colSpan={6}>
                        Loading banners...
                      </td>
                    </tr>
                  ) : banners.length ? (
                    banners.map((banner) => {
                      const status = bannerState(banner);
                      return (
                        <tr key={banner._id} className="align-top hover:bg-zinc-900/60">
                          {editingId === banner._id ? (
                            <td className="px-4 py-4" colSpan={6}>
                              <form className="space-y-4 rounded-3xl border border-zinc-800 bg-zinc-900/40 p-4" onSubmit={saveBanner}>
                                <BannerFields form={editForm} onChange={updateEditForm} onUploadingChange={updateImageUploadState} />
                                <div className="grid gap-3 sm:flex sm:flex-wrap sm:items-center">
                                  <Checkbox label="Active" checked={editForm.isActive} onChange={(value) => updateEditForm("isActive", value)} />
                                  <button type="submit" disabled={isSaving || isImageUploading} className="h-10 rounded-2xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500">
                                    {isImageUploading ? "Uploading image..." : isSaving ? "Saving..." : "Save banner"}
                                  </button>
                                  <button type="button" onClick={() => setEditingId("")} className="h-10 rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-300 hover:bg-zinc-800">
                                    Cancel
                                  </button>
                                </div>
                              </form>
                            </td>
                          ) : (
                            <>
                              <td className="min-w-[390px] px-4 py-4">
                                <div className="flex items-start gap-4">
                                  <BannerPreview banner={banner} />
                                  <div>
                                    <p className="font-semibold text-white">{banner.title}</p>
                                    <p className="mt-1 text-zinc-300">{banner.subtitle || "No subtitle"}</p>
                                    <p className="mt-1 max-w-md leading-5 text-zinc-500">{banner.description || "No description"}</p>
                                    <div className="mt-2 flex flex-wrap gap-2">
                                      <span className="rounded-full border border-zinc-700 bg-zinc-900 px-2 py-1 text-xs font-semibold capitalize text-zinc-400">{formatLabel(banner.type)}</span>
                                      <span className="rounded-full border border-zinc-700 bg-zinc-900 px-2 py-1 text-xs font-semibold text-zinc-400">Sort {banner.sortOrder}</span>
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-4">
                                <p className="font-semibold capitalize text-white">{formatLabel(banner.position)}</p>
                                <p className="mt-1 text-zinc-500">{banner.page || "All pages"}</p>
                              </td>
                              <td className="px-4 py-4">
                                <p className="text-zinc-300">{formatDate(banner.startDate)}</p>
                                <p className="mt-1 text-zinc-500">{formatDate(banner.endDate)}</p>
                              </td>
                              <td className="px-4 py-4">
                                <p className="font-medium text-zinc-300">{relationName(banner.linkedProduct) || "No product"}</p>
                                <p className="mt-1 text-zinc-500">{relationName(banner.linkedCategory) || "No category"}</p>
                              </td>
                              <td className="px-4 py-4">
                                <span className={`rounded-full border px-2.5 py-1 text-xs font-bold capitalize ${statusStyle(status)}`}>{status}</span>
                              </td>
                              <td className="px-4 py-4">
                                <div className="flex w-44 flex-col gap-2">
                                  <button type="button" onClick={() => void updateBannerStatus(banner)} className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm font-semibold text-zinc-300 hover:bg-zinc-800">
                                    {banner.isActive ? "Deactivate" : "Activate"}
                                  </button>
                                  <div className="flex gap-2">
                                    <button type="button" onClick={() => beginEdit(banner)} className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm font-semibold text-zinc-300 hover:bg-zinc-800">
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      disabled={deletingId === banner._id}
                                      onClick={() => void deleteBanner(banner)}
                                      className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm font-semibold text-red-300 hover:bg-red-500/15 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                      {deletingId === banner._id ? "Deleting..." : "Delete"}
                                    </button>
                                  </div>
                                </div>
                              </td>
                            </>
                          )}
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td className="px-4 py-8 text-center text-zinc-500" colSpan={6}>
                        No banners found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-zinc-800 xl:hidden">
              {isLoading ? (
                <div className="p-8 text-center text-sm font-semibold text-zinc-500">Loading banners...</div>
              ) : banners.length ? (
                banners.map((banner) => {
                  const status = bannerState(banner);
                  return (
                    <article key={banner._id} className="p-4 sm:p-5">
                      {editingId === banner._id ? (
                        <form className="space-y-4 rounded-3xl border border-zinc-800 bg-zinc-900/40 p-4" onSubmit={saveBanner}>
                          <BannerFields form={editForm} onChange={updateEditForm} onUploadingChange={updateImageUploadState} />
                          <div className="grid gap-3 sm:flex sm:flex-wrap sm:items-center">
                            <Checkbox label="Active" checked={editForm.isActive} onChange={(value) => updateEditForm("isActive", value)} />
                            <button type="submit" disabled={isSaving || isImageUploading} className="h-11 rounded-2xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500">
                              {isImageUploading ? "Uploading image..." : isSaving ? "Saving..." : "Save banner"}
                            </button>
                            <button type="button" onClick={() => setEditingId("")} className="h-11 rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-300 hover:bg-zinc-800">
                              Cancel
                            </button>
                          </div>
                        </form>
                      ) : (
                        <>
                          <div className="flex min-w-0 items-start gap-4">
                            <BannerPreview banner={banner} />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className={`rounded-full border px-2.5 py-1 text-xs font-bold capitalize ${statusStyle(status)}`}>{status}</span>
                                <span className="rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-xs font-semibold capitalize text-zinc-400">{formatLabel(banner.type)}</span>
                              </div>
                              <h3 className="mt-2 break-words font-admin-heading text-base font-semibold leading-6 text-white">{banner.title}</h3>
                              <p className="mt-1 text-sm text-zinc-400">{banner.subtitle || "No subtitle"}</p>
                            </div>
                          </div>

                          <dl className="mt-4 grid gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-3 text-sm sm:grid-cols-2">
                            <div>
                              <dt className="font-admin-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500">Placement</dt>
                              <dd className="mt-1 capitalize text-zinc-300">{formatLabel(banner.position)}</dd>
                            </div>
                            <div>
                              <dt className="font-admin-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500">Page</dt>
                              <dd className="mt-1 text-zinc-300">{banner.page || "All pages"}</dd>
                            </div>
                            <div>
                              <dt className="font-admin-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500">Schedule</dt>
                              <dd className="mt-1 text-zinc-300">{formatDate(banner.startDate)} → {formatDate(banner.endDate)}</dd>
                            </div>
                            <div>
                              <dt className="font-admin-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500">Linked</dt>
                              <dd className="mt-1 text-zinc-300">{relationName(banner.linkedProduct) || relationName(banner.linkedCategory) || "No product/category"}</dd>
                            </div>
                          </dl>

                          {banner.description ? <p className="mt-3 text-sm leading-6 text-zinc-500">{banner.description}</p> : null}

                          <div className="mt-4 grid gap-2 sm:grid-cols-3">
                            <button type="button" onClick={() => void updateBannerStatus(banner)} className="h-10 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm font-semibold text-zinc-300 hover:bg-zinc-800">
                              {banner.isActive ? "Deactivate" : "Activate"}
                            </button>
                            <button type="button" onClick={() => beginEdit(banner)} className="h-10 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm font-semibold text-zinc-300 hover:bg-zinc-800">
                              Edit
                            </button>
                            <button type="button" disabled={deletingId === banner._id} onClick={() => void deleteBanner(banner)} className="h-10 rounded-xl border border-red-500/30 bg-red-500/10 px-3 text-sm font-semibold text-red-300 hover:bg-red-500/15 disabled:cursor-not-allowed disabled:opacity-50">
                              {deletingId === banner._id ? "Deleting..." : "Delete"}
                            </button>
                          </div>
                        </>
                      )}
                    </article>
                  );
                })
              ) : (
                <div className="p-8 text-center text-sm font-semibold text-zinc-500">No banners found.</div>
              )}
            </div>

            <div className="grid gap-3 border-t border-zinc-800 px-4 py-3 sm:flex sm:items-center sm:justify-between">
              <p className="text-sm text-zinc-500">
                Page {page} of {totalPages}
              </p>
              <div className="grid grid-cols-2 gap-2 sm:flex">
                <button type="button" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm font-semibold text-zinc-300 disabled:cursor-not-allowed disabled:opacity-50">
                  Previous
                </button>
                <button type="button" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)} className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm font-semibold text-zinc-300 disabled:cursor-not-allowed disabled:opacity-50">
                  Next
                </button>
              </div>
            </div>
          </section>
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

function BannerFields({
  form,
  onChange,
  onUploadingChange
}: {
  form: BannerForm;
  onChange: (field: keyof BannerForm, value: string | boolean) => void;
  onUploadingChange: (isUploading: boolean) => void;
}) {
  return (
    <div className="space-y-4">
      <FieldGroup eyebrow="Content" title="Banner copy">
        <div className="grid gap-4 lg:grid-cols-4">
          <Input label="Title" value={form.title} onChange={(value) => onChange("title", value)} />
          <Input label="Subtitle" value={form.subtitle} onChange={(value) => onChange("subtitle", value)} />
          <SelectInput label="Type" value={form.type} options={bannerTypes} onChange={(value) => onChange("type", value)} />
          <SelectInput label="Position" value={form.position} options={bannerPositions} onChange={(value) => onChange("position", value)} />
        </div>
        <Textarea label="Description" value={form.description} onChange={(value) => onChange("description", value)} />
      </FieldGroup>

      <FieldGroup eyebrow="Artwork" title="Desktop and mobile images">
        <div className="grid gap-4 lg:grid-cols-2">
          <ImageUploadField label="Desktop image" value={form.image} onChange={(value) => onChange("image", value)} onUploadingChange={onUploadingChange} helperText="Upload the main hero/banner image from your computer, or paste a hosted URL." />
          <ImageUploadField label="Mobile image" value={form.mobileImage} onChange={(value) => onChange("mobileImage", value)} onUploadingChange={onUploadingChange} helperText="Optional mobile-specific image. Upload a portrait crop for better phone screens." />
        </div>
      </FieldGroup>

      <FieldGroup eyebrow="Actions" title="Buttons and destinations">
        <div className="grid gap-4 lg:grid-cols-4">
          <Input label="Primary button text" value={form.buttonText} onChange={(value) => onChange("buttonText", value)} />
          <Input label="Primary button link" value={form.buttonLink} onChange={(value) => onChange("buttonLink", value)} />
          <Input label="Secondary button text" value={form.secondaryButtonText} onChange={(value) => onChange("secondaryButtonText", value)} />
          <Input label="Secondary button link" value={form.secondaryButtonLink} onChange={(value) => onChange("secondaryButtonLink", value)} />
        </div>
      </FieldGroup>

      <FieldGroup eyebrow="Targeting" title="Schedule and linked records">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Input label="Page key" value={form.page} onChange={(value) => onChange("page", value)} />
          <Input label="Linked product ID" value={form.linkedProduct} onChange={(value) => onChange("linkedProduct", value)} />
          <Input label="Linked category ID" value={form.linkedCategory} onChange={(value) => onChange("linkedCategory", value)} />
          <Input label="Sort order" value={form.sortOrder} onChange={(value) => onChange("sortOrder", value)} type="number" />
          <Input label="Start date" value={form.startDate} onChange={(value) => onChange("startDate", value)} type="date" />
          <Input label="End date" value={form.endDate} onChange={(value) => onChange("endDate", value)} type="date" />
        </div>
      </FieldGroup>

      <FieldGroup eyebrow="Style" title="Colors and overlay">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <ColorInput label="Text color" value={form.textColor} onChange={(value) => onChange("textColor", value)} />
          <ColorInput label="Background color" value={form.backgroundColor} onChange={(value) => onChange("backgroundColor", value)} />
          <ColorInput label="Overlay color" value={form.overlayColor} onChange={(value) => onChange("overlayColor", value)} />
          <Input label="Overlay opacity" value={form.overlayOpacity} onChange={(value) => onChange("overlayOpacity", value)} type="number" />
        </div>
      </FieldGroup>
    </div>
  );
}

function FieldGroup({ eyebrow, title, children }: { eyebrow: string; title: string; children: ReactNode }) {
  return (
    <section className="rounded-3xl border border-zinc-800 bg-zinc-900/35 p-4">
      <div className="mb-4">
        <p className="font-admin-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-400">{eyebrow}</p>
        <h3 className="font-admin-heading mt-1 text-sm font-semibold text-white">{title}</h3>
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

function BannerPreview({ banner }: { banner: Banner }) {
  const [hasError, setHasError] = useState(false);

  return (
    <div className="relative h-24 w-40 shrink-0 overflow-hidden rounded-xl border border-zinc-700" style={{ backgroundColor: banner.backgroundColor }}>
      {banner.image && !hasError ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={banner.image} alt={banner.title} onError={() => setHasError(true)} className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full w-full items-center justify-center px-3 text-center text-xs font-bold text-zinc-500">No image</div>
      )}
      <div className="absolute inset-0" style={{ backgroundColor: banner.overlayColor, opacity: banner.overlayOpacity }} />
      <div className="absolute inset-x-0 bottom-0 p-2">
        <p className="truncate text-xs font-bold" style={{ color: banner.textColor }}>
          {banner.title}
        </p>
      </div>
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl">
      <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">{label}</p>
      <p className="mt-3 text-2xl font-semibold text-white">{value}</p>
    </article>
  );
}

function Select({ value, onChange, options, label }: { value: string; onChange: (value: string) => void; options: string[]; label: string }) {
  return (
    <select
      value={value}
      onChange={(event) => {
        onChange(event.target.value);
      }}
      className="h-11 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm capitalize text-white outline-none focus:border-emerald-500"
    >
      <option value="">{label}</option>
      {options.map((option) => (
        <option key={option} value={option}>
          {formatLabel(option)}
        </option>
      ))}
    </select>
  );
}

function SelectInput({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (value: string) => void }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <Select value={value} onChange={onChange} options={options} label={`Select ${label.toLowerCase()}`} />
    </label>
  );
}

function Input({ label, value, onChange, type = "text" }: { label: string; value: string; onChange: (value: string) => void; type?: string }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <input
        type={type}
        step={type === "number" ? "any" : undefined}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm text-white outline-none focus:border-emerald-500"
      />
    </label>
  );
}

function ColorInput({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <div className="flex h-11 overflow-hidden rounded-xl border border-zinc-700 bg-zinc-900 focus-within:border-emerald-500">
        <input type="color" value={value} onChange={(event) => onChange(event.target.value)} className="h-11 w-12 border-0 bg-transparent p-1" />
        <input value={value} onChange={(event) => onChange(event.target.value)} className="min-w-0 flex-1 border-0 bg-zinc-900 px-3 text-sm text-white outline-none" />
      </div>
    </label>
  );
}

function Textarea({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={3}
        className="w-full resize-none rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
      />
    </label>
  );
}

function Checkbox({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex h-11 items-center gap-3 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm font-semibold text-zinc-300">
      <span className={`h-6 w-11 rounded-full p-0.5 transition ${checked ? "bg-emerald-500" : "bg-zinc-700"}`}>
        <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="sr-only" />
        <span className={`block h-5 w-5 rounded-full bg-white transition ${checked ? "translate-x-5" : ""}`} />
      </span>
      {label}
    </label>
  );
}
