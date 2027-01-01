"use client";

import { emptyLink, hrefForLink, mostNeeds, readNeedLinks, type NeedLinksSettings } from "@shoppilot/shared";
import { NeedLinks } from "@shoppilot/shared/react";
import { useState } from "react";
import { PhotosField } from "../../../../../components/PhotosField";
import { Input, Select } from "../../../../../components/simpleForm";
import { Panel } from "../../../../../dashboard/Panel";
import { examplePrice } from "../../../../../lib/local";
import { useMoney } from "../../../../../lib/useMoney";
import { LinkPicker } from "../../../../hero-kit/LinkPicker";
import { ListEditor } from "../ListEditor";
import { PreviewHint, ShopBlockPage } from "../ShopBlockPage";

const standardTitle = "What are you looking for?";
const emptyChoice: NeedLinksSettings["items"][number] = { label: "", image: "", link: { ...emptyLink(), type: "category" } };

const problemOf = ({ items }: NeedLinksSettings) => {
  if (!items.length) return "Please add a choice.";
  const at = items.findIndex((item) => !item.label.trim() || !hrefForLink(item.link));
  if (at < 0) return "";
  return items[at]!.label.trim() ? `Please choose where choice ${at + 1} goes.` : `Please give choice ${at + 1} a name.`;
};

export default function ShopByNeedPage() {
  const [isUploading, setIsUploading] = useState(false);
  const { formatMoney } = useMoney();

  return (
    <ShopBlockPage<NeedLinksSettings>
      type="need_links"
      standardTitle={standardTitle}
      place={25}
      empty={{ items: [emptyChoice], shape: "round" }}
      isUploading={isUploading}
      read={(section) => readNeedLinks(section.settings)}
      write={({ items, shape }) => ({ settings: { items: items.map((item) => ({ ...item, label: item.label.trim() })), shape } })}
      problemOf={problemOf}
      preview={({ title, subtitle, description, items, shape }) =>
        items.some((item) => item.label.trim()) ? <NeedLinks isPreview items={items} shape={shape} heading={{ title: title.trim() || standardTitle, eyebrow: subtitle.trim(), description: description.trim() }} /> : <PreviewHint>Write a name to see it here.</PreviewHint>
      }
    >
      {({ items, shape }, change) => (
        <>
          <Panel title="What people look for" hint={`Think of what a customer would say: Dry skin, For a wedding, Gifts under ${formatMoney(examplePrice(3000, 30))}.`}>
            <ListEditor items={items} most={mostNeeds} one="choice" empty={emptyChoice} onChange={(next) => change({ items: next })}>
              {(item, changeItem) => (
                <>
                  <Input label="Name" placeholder="For a wedding" value={item.label} onChange={(label) => changeItem({ label: label.slice(0, 40) })} />
                  <div>
                    <p className="mb-2 text-sm font-semibold text-zinc-300">Where it goes</p>
                    <LinkPicker link={item.link} onChange={(link) => changeItem({ link })} />
                  </div>
                  {shape === "words" ? null : <PhotosField single label="Photo" hint="Without a photo, its first letter is shown." value={item.image ? [item.image] : []} onChange={([image = ""]) => changeItem({ image })} onUploadingChange={setIsUploading} />}
                </>
              )}
            </ListEditor>
          </Panel>
          <Panel title="Look">
            <div className="p-4 sm:p-5">
              <Select label="Shape" value={shape} onChange={(value) => change({ shape: value as NeedLinksSettings["shape"] })} options={[["round", "Round photos"], ["tall", "Tall photos"], ["words", "Only words, as buttons"]]} />
            </div>
          </Panel>
        </>
      )}
    </ShopBlockPage>
  );
}
