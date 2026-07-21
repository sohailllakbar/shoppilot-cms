"use client";

import { useEffect, useState } from "react";
import { getToken } from "../lib/auth";
import { apiBaseUrl, type ApiResponse } from "../lib/api";
import type { UploadImageResponse } from "../uploads/types";

const allowedImageTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const maxImageSize = 5 * 1024 * 1024;

type ImageUploadFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onUploadingChange?: (isUploading: boolean) => void;
  helperText?: string;
};

export function ImageUploadField({
  label,
  value,
  onChange,
  onUploadingChange,
  helperText = "JPG, PNG, or WEBP. Maximum size 5 MB.",
}: ImageUploadFieldProps) {
  const [previewUrl, setPreviewUrl] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const uploadFile = async (file: File) => {
    setError("");
    setSuccess("");

    if (!allowedImageTypes.includes(file.type)) {
      setError("Only JPG, JPEG, PNG, and WEBP images are allowed.");
      return;
    }

    if (file.size > maxImageSize) {
      setError("Image must be 5MB or smaller.");
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(file));
    setIsUploading(true);
    onUploadingChange?.(true);

    try {
      const formData = new FormData();
      formData.append("image", file);
      const token = getToken();
      const response = await fetch(`${apiBaseUrl}/api/uploads/image`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        body: formData,
      });
      const payload = (await response.json().catch(() => ({
        success: false,
        message: "Invalid upload response",
      }))) as ApiResponse<UploadImageResponse>;
      const uploadedImage = payload.data;

      if (!response.ok || !payload.success || !uploadedImage?.url) {
        throw new Error(payload.message || "Image upload failed");
      }

      onChange(uploadedImage.url);
      setSuccess("Image uploaded. Save the form to apply it.");
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Image upload failed.");
    } finally {
      setIsUploading(false);
      onUploadingChange?.(false);
    }
  };

  return (
    <label className="block">
      <span className="mb-2 block text-sm font-black text-zinc-100">{label}</span>
      <div className="overflow-hidden rounded-3xl border border-white/10 bg-zinc-950 shadow-xl shadow-black/20">
        <div className="grid gap-4 p-3 sm:grid-cols-[132px_minmax(0,1fr)] sm:p-4">
          <div className="group relative flex aspect-square items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-zinc-900 to-zinc-800">
            {previewUrl || value ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={previewUrl || value} alt={label} className="h-full w-full object-cover" />
            ) : (
              <div className="px-3 text-center">
                <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-2xl border border-dashed border-zinc-600 text-lg text-zinc-500">
                  +
                </span>
                <span className="mt-2 block text-xs font-bold text-zinc-500">No image yet</span>
              </div>
            )}
            {isUploading ? (
              <div className="absolute inset-0 grid place-items-center bg-zinc-950/70 backdrop-blur-sm">
                <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-[10px] font-black uppercase tracking-[0.14em] text-emerald-200">
                  Uploading
                </span>
              </div>
            ) : null}
          </div>
          <div className="min-w-0 space-y-3">
            <input
              type="url"
              value={value}
              onChange={(event) => {
                setSuccess("");
                setError("");
                onChange(event.target.value);
              }}
              placeholder="Paste image URL or upload from your computer"
              className="min-h-11 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-3 text-sm font-medium text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-400/60 focus:ring-2 focus:ring-emerald-400/20"
            />
            <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.03] p-3 transition hover:border-emerald-400/40 hover:bg-emerald-400/5">
              <input
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/webp"
                disabled={isUploading}
                onChange={(event) => {
                  const file = event.target.files?.[0] ?? null;
                  if (file) void uploadFile(file);
                  event.target.value = "";
                }}
                className="block w-full cursor-pointer text-sm text-zinc-400 file:mr-3 file:cursor-pointer file:rounded-xl file:border-0 file:bg-emerald-400 file:px-3 file:py-2 file:text-sm file:font-black file:text-zinc-950 disabled:cursor-not-allowed disabled:opacity-60"
              />
            </div>
            <p className="text-xs leading-5 text-zinc-500">
              {isUploading ? "Uploading image..." : helperText}
            </p>
            {success ? (
              <p className="rounded-2xl border border-emerald-400/25 bg-emerald-400/10 px-3 py-2 text-xs font-semibold text-emerald-200">
                {success}
              </p>
            ) : null}
            {error ? (
              <p className="rounded-2xl border border-rose-400/25 bg-rose-400/10 px-3 py-2 text-xs font-semibold text-rose-200">
                {error}
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </label>
  );
}
