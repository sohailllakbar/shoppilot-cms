"use client";

import { PhotoLinks, type PhotoLinksLook } from "@shoppilot/shared/react";
import Link from "next/link";
import { FieldGrid, MoreSettings } from "../../../../components/formParts";
import { Input, Select } from "../../../../components/simpleForm";
import { SmallPhoto } from "../../../../components/SmallPhoto";
import { Panel } from "../../../../dashboard/Panel";
import { useData } from "../../../../lib/useData";
import { choiceOf, optionsOf, titlePlaces, type TitlePlace } from "./settingsOf";
import { PreviewHint, ShopBlockPage } from "./ShopBlockPage";

type Shelf = { _id: string; name: string; coverImage?: string; isActive?: boolean };

const kinds = {
  category_grid: { one: "category", many: "categories", title: "Shop by Category", source: "categories", list: "/api/categories?page=1&limit=8&isActive=true", home: "/categories", place: 20 },
  collection_grid: { one: "collection", many: "collections", title: "Shop by Collection", source: "collections", list: "/api/collections?page=1&limit=8&isActive=true", home: "/collections", place: 20 }
} as const;

const looks = [["editorial", "Name on the photo, with a button"], ["minimal", "Name on the photo, with a small line"], ["boutique", "Name below the photo"]] as const;
const shapes = [["4/5", "Tall"], ["3/4", "Very tall"], ["1/1", "Square"], ["4/3", "Wide"]] as const;
const onComputer = [["3", "3"], ["2", "2"], ["4", "4"]] as const;
const onPhone = [["2", "2"], ["1", "1, large"]] as const;
const names = [["always", "Always"], ["hover", "Only under the mouse"], ["hidden", "Never"]] as const;
const shades = [["medium", "Medium"], ["light", "Light"], ["dark", "Dark"]] as const;
const gaps = [["normal", "Normal"], ["compact", "Small"], ["spacious", "Large"]] as const;
const corners = [["medium", "A little round"], ["small", "Like the rest of your store"], ["large", "Very round"]] as const;
const widths = [["full", "To the edges of the screen"], ["wide", "Wide"], ["contained", "Narrow"]] as const;
const middles = [["center", "The middle"], ["top", "The top"], ["bottom", "The bottom"], ["left", "The left side"], ["right", "The right side"]] as const;

type PhotoForm = Required<Omit<PhotoLinksLook, "imageFit" | "showButton">> & { titlePlace: TitlePlace; buttonText: string };

const emptyForm: PhotoForm = { cardStyle: "editorial", titleDisplayMode: "always", overlayStrength: "medium", desktopColumns: "3", mobileColumns: "2", aspectRatio: "4/5", borderRadius: "medium", gridGap: "normal", sectionWidth: "full", imageFocalPoint: "center", titlePlace: "center", buttonText: "Shop now" };

/** "Shop by category" and "Shop by collection" are the same block with other photos. */
export function PhotoLinksPage({ type }: { type: keyof typeof kinds }) {
  const kind = kinds[type];
  const { data } = useData<{ items?: Shelf[]; collections?: Shelf[] }>(kind.list);
  const shelves = data?.items ?? data?.collections;
  const shown = (shelves ?? []).filter(({ coverImage }) => coverImage);
  const withoutPhoto = (shelves ?? []).filter(({ coverImage }) => !coverImage);

  return (
    <ShopBlockPage<PhotoForm>
      type={type}
      standardTitle={kind.title}
      place={kind.place}
      automatic={type === "category_grid" ? "categories" : undefined}
      empty={emptyForm}
      read={({ settings, description, buttonText }) => ({
        cardStyle: choiceOf(settings.cardStyle, looks),
        titleDisplayMode: choiceOf(settings.titleDisplayMode, names),
        overlayStrength: choiceOf(settings.overlayStrength, shades),
        desktopColumns: choiceOf(settings.desktopColumns, onComputer),
        mobileColumns: choiceOf(settings.mobileColumns, onPhone),
        aspectRatio: choiceOf(settings.aspectRatio, shapes),
        borderRadius: choiceOf(settings.borderRadius, corners),
        gridGap: choiceOf(settings.gridGap, gaps),
        sectionWidth: choiceOf(settings.sectionWidth, widths),
        imageFocalPoint: choiceOf(settings.imageFocalPoint, middles),
        titlePlace: choiceOf(settings.headingAlign, titlePlaces),
        buttonText: settings.showButton === false ? "" : buttonText || "Shop now",
        description: settings.showDescription === true ? description : ""
      })}
      write={({ titlePlace, buttonText, title, subtitle: _above, description, isActive: _shown, ...look }) => ({
        title: title.trim() || kind.title,
        dataSource: kind.source,
        buttonText: buttonText.trim(),
        settings: { ...look, headingAlign: titlePlace, showButton: Boolean(buttonText.trim()), showDescription: Boolean(description.trim()) }
      })}
      problemOf={() => ""}
      preview={({ title, subtitle, description, titlePlace, buttonText, ...look }) =>
        shown.length ? (
          <PhotoLinks isPreview heading={{ title: title.trim() || kind.title, eyebrow: subtitle.trim(), description: description.trim(), align: titlePlace }} items={shown.map(({ _id, name, coverImage }) => ({ id: _id, name, image: coverImage, href: "#" }))} look={{ ...look, showButton: Boolean(buttonText.trim()) }} buttonText={buttonText.trim()} />
        ) : (
          <PreviewHint>{shelves ? `Give a ${kind.one} a photo to see it here.` : "Loading…"}</PreviewHint>
        )
      }
    >
      {(form, change) => (
        <>
          <Panel title={`Which ${kind.many}`} hint={`The first eight that have a photo, in the order of your list.`} link={[`Change your ${kind.many}`, kind.home]} isLoading={!shelves}>
            {shown.length ? (
              <ul className="flex flex-wrap gap-3 p-4 sm:p-5">
                {shown.map(({ _id, name, coverImage }) => (
                  <li key={_id} className="flex min-w-0 items-center gap-2 rounded-xl border border-zinc-800 p-2 pr-4 text-sm font-semibold text-strong"><SmallPhoto src={coverImage ?? ""} /> <span className="min-w-0 break-words">{name}</span></li>
                ))}
              </ul>
            ) : <p className="p-4 text-sm leading-6 text-zinc-300 sm:p-5">No {kind.one} has a photo yet, so your customers do not see this part.</p>}
            {withoutPhoto.length ? (
              <p className="border-t border-zinc-800 p-4 text-sm leading-6 text-amber-300 sm:px-5">
                Without a photo, so not shown here:{" "}
                {withoutPhoto.map(({ _id, name }, index) => <span key={_id}>{index ? ", " : ""}<Link href={`${kind.home}/${_id}`} className="font-semibold underline underline-offset-4">{name}</Link></span>)}.
              </p>
            ) : null}
          </Panel>
          <Panel title="Look">
            <FieldGrid>
              <Select label="Where the name is" value={form.cardStyle} onChange={(cardStyle) => change({ cardStyle: cardStyle as PhotoForm["cardStyle"] })} options={optionsOf(looks)} />
              <Select label="Shape of the photos" value={form.aspectRatio} onChange={(aspectRatio) => change({ aspectRatio: aspectRatio as PhotoForm["aspectRatio"] })} options={optionsOf(shapes)} />
              <Select label="Side by side on a computer" value={form.desktopColumns} onChange={(desktopColumns) => change({ desktopColumns })} options={optionsOf(onComputer)} />
              <Select label="Side by side on a phone" value={form.mobileColumns} onChange={(mobileColumns) => change({ mobileColumns })} options={optionsOf(onPhone)} />
              <Input label="Words on each photo" hint="Leave it empty for only the name." placeholder="Shop now" value={form.buttonText} onChange={(buttonText) => change({ buttonText: buttonText.slice(0, 24) })} />
            </FieldGrid>
          </Panel>
          <MoreSettings title="Small details">
            <Select label="Title" value={form.titlePlace} onChange={(titlePlace) => change({ titlePlace: titlePlace as TitlePlace })} options={optionsOf(titlePlaces)} />
            {form.cardStyle === "boutique" ? null : (
              <>
                <Select label="Show the names" value={form.titleDisplayMode} onChange={(titleDisplayMode) => change({ titleDisplayMode: titleDisplayMode as PhotoForm["titleDisplayMode"] })} options={optionsOf(names)} />
                <Select label="Dark shade behind the names" value={form.overlayStrength} onChange={(overlayStrength) => change({ overlayStrength: overlayStrength as PhotoForm["overlayStrength"] })} options={optionsOf(shades)} />
              </>
            )}
            <Select label="Keep in the picture" hint="When a photo is cut to fit." value={form.imageFocalPoint} onChange={(imageFocalPoint) => change({ imageFocalPoint: imageFocalPoint as PhotoForm["imageFocalPoint"] })} options={optionsOf(middles)} />
            <Select label="Space between" value={form.gridGap} onChange={(gridGap) => change({ gridGap: gridGap as PhotoForm["gridGap"] })} options={optionsOf(gaps)} />
            <Select label="Corners" value={form.borderRadius} onChange={(borderRadius) => change({ borderRadius: borderRadius as PhotoForm["borderRadius"] })} options={optionsOf(corners)} />
            <Select label="Width" value={form.sectionWidth} onChange={(sectionWidth) => change({ sectionWidth: sectionWidth as PhotoForm["sectionWidth"] })} options={optionsOf(widths)} />
          </MoreSettings>
        </>
      )}
    </ShopBlockPage>
  );
}
