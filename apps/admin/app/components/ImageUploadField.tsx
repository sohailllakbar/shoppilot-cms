"use client";

import { PhotosField } from "./PhotosField";

type ImageUploadFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onUploadingChange?: (isUploading: boolean) => void;
  helperText?: string;
};

/** One wide photo, for banners and page sections. */
export function ImageUploadField({ label, value, onChange, onUploadingChange, helperText }: ImageUploadFieldProps) {
  return <PhotosField single look="wide" label={label} hint={helperText} value={value ? [value] : []} onChange={([url = ""]) => onChange(url)} onUploadingChange={onUploadingChange} />;
}
