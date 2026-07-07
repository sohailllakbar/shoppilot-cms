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

export function ImageUploadField({ label, value, onChange, onUploadingChange, helperText = "JPG, PNG, or WEBP. Maximum size 5 MB." }: ImageUploadFieldProps) {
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
        body: formData
      });
      const payload = (await response.json().catch(() => ({ success: false, message: "Invalid upload response" }))) as ApiResponse<UploadImageResponse>;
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
      <span className="mb-2 block text-sm font-semibold text-slate-700">{label}</span>
      <div className="overflow-hidden rounded-xl border border-slate-300 bg-white">
        <div className="grid gap-3 p-3 sm:grid-cols-[104px_minmax(0,1fr)]">
          <div className="flex aspect-square items-center justify-center overflow-hidden rounded-lg bg-slate-100">
            {previewUrl || value ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={previewUrl || value} alt={label} className="h-full w-full object-cover" />
            ) : (
              <span className="px-2 text-center text-xs font-bold text-slate-400">No image</span>
            )}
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
              className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
            />
            <input
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/webp"
              disabled={isUploading}
              onChange={(event) => {
                const file = event.target.files?.[0] ?? null;
                if (file) void uploadFile(file);
                event.target.value = "";
              }}
              className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-950 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white disabled:cursor-not-allowed disabled:opacity-60"
            />
            <p className="text-xs leading-5 text-slate-500">{isUploading ? "Uploading image..." : helperText}</p>
            {success ? <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">{success}</p> : null}
            {error ? <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">{error}</p> : null}
          </div>
        </div>
      </div>
    </label>
  );
}
