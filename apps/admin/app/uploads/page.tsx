"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { AuthGuard } from "../components/AuthGuard";
import { apiBaseUrl, type ApiResponse } from "../lib/api";
import { getToken } from "../lib/auth";
import type { UploadedAsset, UploadImageResponse } from "./types";

const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const maxFileSize = 5 * 1024 * 1024;

const formatBytes = (bytes: number) => {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB"];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** index).toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
};

const formatDate = (value: string) => new Intl.DateTimeFormat("en-PK", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));

export default function UploadsPage() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadedAssets, setUploadedAssets] = useState<UploadedAsset[]>([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [copiedValue, setCopiedValue] = useState("");

  const previewUrl = useMemo(() => (selectedFile ? URL.createObjectURL(selectedFile) : ""), [selectedFile]);
  const latestAsset = uploadedAssets[0] ?? null;

  const validateFile = (file: File) => {
    if (!allowedTypes.includes(file.type)) return "Only JPG, JPEG, PNG, and WEBP images are allowed.";
    if (file.size > maxFileSize) return "Image must be 5MB or smaller.";
    return "";
  };

  const chooseFile = (file: File | null) => {
    setMessage("");
    setError("");
    setCopiedValue("");
    if (!file) {
      setSelectedFile(null);
      return;
    }
    const validationError = validateFile(file);
    if (validationError) {
      setSelectedFile(null);
      setError(validationError);
      return;
    }
    setSelectedFile(file);
  };

  const uploadImage = async () => {
    if (!selectedFile) {
      setError("Select an image before uploading.");
      return;
    }

    setIsUploading(true);
    setMessage("");
    setError("");
    try {
      const formData = new FormData();
      formData.append("image", selectedFile);

      const token = getToken();
      const response = await fetch(`${apiBaseUrl}/api/uploads/image`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        body: formData
      });
      const payload = (await response.json().catch(() => ({ success: false, message: "Invalid API response" }))) as ApiResponse<UploadImageResponse>;

      const uploadedImage = payload.data;
      if (!response.ok || !payload.success || !uploadedImage?.url || !uploadedImage.publicId) {
        throw new Error(payload.message || "Image upload failed");
      }

      setUploadedAssets((current) => [
        {
          url: uploadedImage.url,
          publicId: uploadedImage.publicId,
          fileName: selectedFile.name,
          fileSize: selectedFile.size,
          uploadedAt: new Date().toISOString()
        },
        ...current
      ]);
      setMessage("Image uploaded successfully.");
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Image upload failed");
    } finally {
      setIsUploading(false);
    }
  };

  const copyText = async (value: string) => {
    await navigator.clipboard.writeText(value);
    setCopiedValue(value);
    setMessage("Copied to clipboard.");
  };

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto max-w-7xl space-y-6">
          <section className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase text-slate-500">Uploads</p>
              <h1 className="mt-1 text-2xl font-semibold text-slate-950">Image Upload Console</h1>
              <p className="mt-1 text-sm text-slate-500">Upload catalog and CMS images to the configured media provider.</p>
            </div>
            <Link href="/dashboard" className="w-fit rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50">
              Back to dashboard
            </Link>
          </section>

          <section className="grid gap-4 sm:grid-cols-3">
            <SummaryCard label="Session uploads" value={String(uploadedAssets.length)} />
            <SummaryCard label="Max file size" value="5 MB" />
            <SummaryCard label="Accepted formats" value="JPG PNG WEBP" />
          </section>

          {message ? <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">{message}</div> : null}
          {error ? <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</div> : null}

          <section className="grid gap-6 xl:grid-cols-[420px_minmax(0,1fr)]">
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-950">Upload image</h2>
              <label className="mt-5 flex min-h-44 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 text-center hover:bg-slate-100">
                <input type="file" accept="image/jpeg,image/jpg,image/png,image/webp" className="sr-only" onChange={(event) => chooseFile(event.target.files?.[0] ?? null)} />
                <span className="text-sm font-semibold text-slate-700">Choose image file</span>
                <span className="mt-1 text-xs text-slate-500">JPG, PNG, or WEBP up to 5MB</span>
              </label>

              {selectedFile ? (
                <div className="mt-4 rounded-lg border border-slate-200 bg-white p-3">
                  <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={previewUrl} alt={selectedFile.name} className="aspect-video w-full object-cover" />
                  </div>
                  <div className="mt-3 text-sm text-slate-600">
                    <p className="font-semibold text-slate-950">{selectedFile.name}</p>
                    <p className="mt-1">{selectedFile.type} / {formatBytes(selectedFile.size)}</p>
                  </div>
                  <button type="button" disabled={isUploading} onClick={() => void uploadImage()} className="mt-4 h-10 w-full rounded-lg bg-slate-950 px-4 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400">
                    {isUploading ? "Uploading..." : "Upload image"}
                  </button>
                </div>
              ) : null}
            </section>

            <section className="space-y-4">
              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-950">Latest upload</h2>
                {latestAsset ? (
                  <div className="mt-4 grid gap-4 lg:grid-cols-[220px_minmax(0,1fr)]">
                    <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={latestAsset.url} alt={latestAsset.fileName} className="aspect-square w-full object-cover" />
                    </div>
                    <div className="min-w-0 space-y-3">
                      <FieldValue label="URL" value={latestAsset.url} copied={copiedValue === latestAsset.url} onCopy={() => void copyText(latestAsset.url)} />
                      <FieldValue label="Public ID" value={latestAsset.publicId} copied={copiedValue === latestAsset.publicId} onCopy={() => void copyText(latestAsset.publicId)} />
                      <p className="text-sm text-slate-500">{latestAsset.fileName} / {formatBytes(latestAsset.fileSize)} / {formatDate(latestAsset.uploadedAt)}</p>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 rounded-lg border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">No image uploaded in this session yet.</div>
                )}
              </section>

              <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-200 px-4 py-3">
                  <h2 className="text-lg font-semibold text-slate-950">Session history</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Image</th>
                        <th className="px-4 py-3 font-semibold">File</th>
                        <th className="px-4 py-3 font-semibold">Public ID</th>
                        <th className="px-4 py-3 font-semibold">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {uploadedAssets.length ? (
                        uploadedAssets.map((asset) => (
                          <tr key={`${asset.publicId}-${asset.uploadedAt}`} className="hover:bg-slate-50">
                            <td className="px-4 py-3">
                              <div className="h-14 w-14 overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={asset.url} alt={asset.fileName} className="h-full w-full object-cover" />
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <p className="font-semibold text-slate-950">{asset.fileName}</p>
                              <p className="mt-1 text-xs text-slate-500">{formatBytes(asset.fileSize)} / {formatDate(asset.uploadedAt)}</p>
                            </td>
                            <td className="max-w-xs truncate px-4 py-3 text-slate-600">{asset.publicId}</td>
                            <td className="px-4 py-3">
                              <button type="button" onClick={() => void copyText(asset.url)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                                Copy URL
                              </button>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td className="px-4 py-10 text-center text-slate-500" colSpan={4}>No uploads in this session.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </section>
          </section>
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-semibold text-slate-500">{label}</p>
      <p className="mt-3 text-2xl font-semibold text-slate-950">{value}</p>
    </article>
  );
}

function FieldValue({ label, value, copied, onCopy }: { label: string; value: string; copied: boolean; onCopy: () => void }) {
  return (
    <div>
      <p className="text-sm font-semibold text-slate-700">{label}</p>
      <div className="mt-2 flex gap-2">
        <input readOnly value={value} className="h-10 min-w-0 flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm text-slate-700" />
        <button type="button" onClick={onCopy} className="rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
    </div>
  );
}
