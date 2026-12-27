"use client";

import { readBeforeAfter, type BeforeAfterSettings } from "@shoppilot/shared";
import { BeforeAfter } from "@shoppilot/shared/react";
import { useState } from "react";
import { PhotosField } from "../../../../../components/PhotosField";
import { Input } from "../../../../../components/simpleForm";
import { Panel } from "../../../../../dashboard/Panel";
import { PreviewHint, ShopBlockPage } from "../ShopBlockPage";

const standardTitle = "See the difference";

/** The box takes the shape of the first photo, so nothing important is cut off. */
const measure = (url: string) =>
  new Promise<number>((resolve) => {
    const photo = new Image();
    photo.onload = () => resolve(Math.round(Math.min(2.4, Math.max(0.5, photo.naturalWidth / photo.naturalHeight)) * 1000) / 1000);
    photo.onerror = () => resolve(0.8);
    photo.src = url;
  });

export default function BeforeAndAfterPage() {
  const [uploading, setUploading] = useState({ before: false, after: false });

  return (
    <ShopBlockPage<BeforeAfterSettings>
      type="before_after"
      standardTitle={standardTitle}
      place={48}
      empty={{ before: "", after: "", beforeLabel: "Before", afterLabel: "After", note: "", ratio: 0.8 }}
      isUploading={uploading.before || uploading.after}
      read={(section) => readBeforeAfter(section.settings)}
      write={({ before, after, beforeLabel, afterLabel, note, ratio }) => ({ settings: { before, after, beforeLabel: beforeLabel.trim(), afterLabel: afterLabel.trim(), note: note.trim(), ratio } })}
      problemOf={({ before, after }) => (!before ? "Please add the first photo." : !after ? "Please add the second photo." : "")}
      preview={({ title, subtitle, description, before, after, beforeLabel, afterLabel, note, ratio }) =>
        before && after ? (
          <BeforeAfter before={before} after={after} beforeLabel={beforeLabel} afterLabel={afterLabel} note={note} ratio={ratio} heading={{ title: title.trim() || standardTitle, eyebrow: subtitle.trim(), description: description.trim() }} />
        ) : (
          <PreviewHint>Add both photos to see it here.</PreviewHint>
        )
      }
    >
      {(form, change) => (
        <>
          <Panel title="Two photos" hint="Take both from the same place and in the same light. Use only real photos: customers trust you.">
            <div className="grid gap-6 p-4 sm:grid-cols-2 sm:p-5">
              <PhotosField
                single
                label="First photo"
                value={form.before ? [form.before] : []}
                onChange={([before = ""]) => {
                  change({ before });
                  if (before) void measure(before).then((ratio) => change({ ratio }));
                }}
                onUploadingChange={(before) => setUploading((current) => ({ ...current, before }))}
              />
              <PhotosField single label="Second photo" value={form.after ? [form.after] : []} onChange={([after = ""]) => change({ after })} onUploadingChange={(after) => setUploading((current) => ({ ...current, after }))} />
              <Input label="Word on the first photo" placeholder="Before" value={form.beforeLabel} onChange={(beforeLabel) => change({ beforeLabel: beforeLabel.slice(0, 24) })} />
              <Input label="Word on the second photo" placeholder="After" value={form.afterLabel} onChange={(afterLabel) => change({ afterLabel: afterLabel.slice(0, 24) })} />
              <div className="sm:col-span-2">
                <Input label="Small line under the photos" hint="Such as: After 4 weeks. It is not the same for everybody." value={form.note} onChange={(note) => change({ note: note.slice(0, 200) })} />
              </div>
            </div>
          </Panel>
        </>
      )}
    </ShopBlockPage>
  );
}
