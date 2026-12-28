"use client";

import { useState } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { useAdminToast } from "../components/AdminToast";
import { AuthGuard } from "../components/AuthGuard";
import { FormSection } from "../components/formParts";
import { listFrame, ListPage, PageHead } from "../components/listParts";
import { PhotosField } from "../components/PhotosField";
import { RowButton } from "../components/simpleForm";
import { SmallPhoto } from "../components/SmallPhoto";

export default function UploadPhotosPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <UploadPhotos />
      </AdminLayout>
    </AuthGuard>
  );
}

function UploadPhotos() {
  const toast = useAdminToast();
  const [photos, setPhotos] = useState<string[]>([]);

  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("The link is copied.");
    } catch {
      toast.error("Your browser does not allow this. Hold the link, and copy it yourself.");
    }
  };

  return (
    <ListPage isNarrow>
      <PageHead title="Upload photos">You do not need this page for products, banners or your logo: every one of them has its own button for photos. Here you get the link to a photo, to use it somewhere else.</PageHead>
      <FormSection title="Photos">
        <PhotosField label="Add photos, or choose from your store" value={photos} onChange={setPhotos} />
      </FormSection>
      {photos.length ? (
        <ul className={listFrame}>
          {photos.map((url) => (
            <li key={url} className="flex flex-wrap items-center gap-3 p-4 sm:flex-nowrap sm:p-5">
              <SmallPhoto src={url} className="h-14 w-14 rounded-xl" />
              <span className="min-w-0 flex-1 basis-40 select-all break-all text-sm leading-6 text-zinc-300">{url}</span>
              <RowButton onClick={() => void copy(url)}>Copy the link</RowButton>
            </li>
          ))}
        </ul>
      ) : null}
    </ListPage>
  );
}
