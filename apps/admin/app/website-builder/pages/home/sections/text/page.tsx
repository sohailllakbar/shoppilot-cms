"use client";

import { hrefForLink, linkFromPath, readTextBlock, type HeroLink, type TextBlockSettings } from "@shoppilot/shared";
import { TextBlock } from "@shoppilot/shared/react";
import { useState } from "react";
import { FieldGrid } from "../../../../../components/formParts";
import { PhotosField } from "../../../../../components/PhotosField";
import { Area, Select } from "../../../../../components/simpleForm";
import { Panel } from "../../../../../dashboard/Panel";
import { toneOptions } from "../blockWords";
import { ButtonFields } from "../ButtonFields";
import { buttonProblem, optionsOf, titlePlaces } from "../settingsOf";
import { PreviewHint, ShopBlockPage } from "../ShopBlockPage";

type TextForm = TextBlockSettings & { description: string; image: string; buttonText: string; link: HeroLink };

export default function TextSectionPage() {
  const [isUploading, setIsUploading] = useState(false);

  return (
    <ShopBlockPage<TextForm>
      type="content"
      standardTitle="You can leave this empty"
      words="short"
      place={65}
      isUploading={isUploading}
      empty={{ align: "center", tone: "light", description: "", image: "", buttonText: "", link: linkFromPath("") }}
      read={({ settings, description, image, buttonText, buttonLink }) => ({ ...readTextBlock(settings), description, image, buttonText, link: linkFromPath(buttonLink) })}
      write={({ align, tone, image, buttonText, link }) => ({ image, buttonText: buttonText.trim(), buttonLink: buttonText.trim() ? (hrefForLink(link) ?? "") : "", settings: { align, tone } })}
      problemOf={({ description, buttonText, link }) => (!description.trim() ? "Please write a few words." : buttonProblem(buttonText, link))}
      preview={({ title, subtitle, description, image, buttonText, align, tone }) =>
        title.trim() || description.trim() || image ? <TextBlock isPreview eyebrow={subtitle.trim()} title={title.trim()} text={description} image={image} buttonText={buttonText} align={align} tone={tone} /> : <PreviewHint>Your words show up here.</PreviewHint>
      }
    >
      {(form, change) => (
        <>
          <Panel title="Your words">
            <div className="space-y-5 p-4 sm:p-5">
              <Area label="Text" rows={6} value={form.description} onChange={(description) => change({ description })} />
              <PhotosField single look="wide" label="Photo" hint="A wide one. You can leave this out." value={form.image ? [form.image] : []} onChange={([image = ""]) => change({ image })} onUploadingChange={setIsUploading} />
            </div>
          </Panel>
          <Panel title="Button" hint="You can leave this out.">
            <div className="p-4 sm:p-5"><ButtonFields placeholder="Read more" words={form.buttonText} link={form.link} onChange={({ words, link }) => change({ ...(words === undefined ? {} : { buttonText: words }), ...(link ? { link } : {}) })} /></div>
          </Panel>
          <Panel title="Look">
            <FieldGrid>
              <Select label="Words" value={form.align} onChange={(align) => change({ align: align as TextForm["align"] })} options={optionsOf(titlePlaces)} />
              <Select label="Background" value={form.tone} onChange={(tone) => change({ tone: tone as TextForm["tone"] })} options={optionsOf(toneOptions)} />
            </FieldGrid>
          </Panel>
        </>
      )}
    </ShopBlockPage>
  );
}
