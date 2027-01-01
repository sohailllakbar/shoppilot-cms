"use client";

import { emptyLink, hrefForLink, mostFacts, readStory, type StorySettings } from "@shoppilot/shared";
import { Story } from "@shoppilot/shared/react";
import { useState } from "react";
import { FieldGrid } from "../../../../../components/formParts";
import { PhotosField } from "../../../../../components/PhotosField";
import { Area, Input, Select } from "../../../../../components/simpleForm";
import { Panel } from "../../../../../dashboard/Panel";
import { here } from "../../../../../lib/local";
import { LinkPicker } from "../../../../hero-kit/LinkPicker";
import { toneOptions } from "../blockWords";
import { optionsOf } from "../settingsOf";
import { ListEditor } from "../ListEditor";
import { ShopBlockPage } from "../ShopBlockPage";

const standardTitle = "Our story";

type StoryForm = StorySettings & { image: string; description: string; buttonText: string };

export default function StoryPage() {
  const [isUploading, setIsUploading] = useState(false);

  return (
    <ShopBlockPage<StoryForm>
      type="story"
      standardTitle={standardTitle}
      words="short"
      place={65}
      empty={{ image: "", description: "", buttonText: "", side: "left", tone: "soft", link: emptyLink(), facts: [] }}
      isUploading={isUploading}
      read={(section) => ({ ...readStory(section.settings), image: section.image, description: section.description, buttonText: section.buttonText })}
      write={({ image, buttonText, side, tone, link, facts }) => ({ image, buttonText: buttonText.trim(), buttonLink: hrefForLink(link) ?? "", settings: { side, tone, link, facts: facts.map(({ big, small }) => ({ big: big.trim(), small: small.trim() })) } })}
      problemOf={({ image, description, buttonText, link, facts }) =>
        !image ? "Please add a photo." : !description.trim() ? "Please write a few words." : buttonText.trim() && !hrefForLink(link) ? "Please choose where the button goes, or leave out its words." : facts.some((fact) => !fact.big.trim()) ? "Please fill in every fact, or remove it." : ""
      }
      preview={({ title, subtitle, description, image, buttonText, side, tone, link, facts }) => <Story isPreview title={title.trim() || standardTitle} eyebrow={subtitle.trim()} text={description || "Your words show up here."} image={image} buttonText={buttonText} side={side} tone={tone} link={link} facts={facts} />}
    >
      {(form, change) => (
        <>
          <Panel title="Photo and words" hint="Who are you, and why do you make this? Two or three short sentences are enough.">
            <div className="space-y-5 p-4 sm:p-5">
              <PhotosField single label="Photo" value={form.image ? [form.image] : []} onChange={([image = ""]) => change({ image })} onUploadingChange={setIsUploading} />
              <Area label="Your words" value={form.description} onChange={(description) => change({ description })} />
            </div>
          </Panel>
          <Panel title="Button" hint="You can leave this out.">
            <div className="space-y-5 p-4 sm:p-5">
              <Input label="Words on the button" placeholder="Read more about us" value={form.buttonText} onChange={(buttonText) => change({ buttonText: buttonText.slice(0, 40) })} />
              {form.buttonText.trim() ? (
                <div>
                  <p className="mb-2 text-sm font-semibold text-zinc-300">Where it goes</p>
                  <LinkPicker link={form.link} onChange={(link) => change({ link })} />
                </div>
              ) : null}
            </div>
          </Panel>
          <Panel title="Short facts" hint={`Up to three, such as: 12 years, made by hand in ${here().cities[0]}. You can leave this out.`}>
            <ListEditor items={form.facts} most={mostFacts} one="fact" empty={{ big: "", small: "" }} onChange={(facts) => change({ facts })}>
              {(fact, changeFact) => (
                <div className="grid gap-4 sm:grid-cols-[180px_minmax(0,1fr)]">
                  <Input label="Large" placeholder="12 years" value={fact.big} onChange={(big) => changeFact({ big: big.slice(0, 16) })} />
                  <Input label="Small" placeholder="of sewing by hand" value={fact.small} onChange={(small) => changeFact({ small: small.slice(0, 60) })} />
                </div>
              )}
            </ListEditor>
          </Panel>
          <Panel title="Look">
            <FieldGrid>
              <Select label="Photo on a computer" value={form.side} onChange={(side) => change({ side: side as StorySettings["side"] })} options={[["left", "On the left"], ["right", "On the right"]]} />
              <Select label="Background" value={form.tone} onChange={(tone) => change({ tone: tone as StorySettings["tone"] })} options={optionsOf(toneOptions)} />
            </FieldGrid>
          </Panel>
        </>
      )}
    </ShopBlockPage>
  );
}
