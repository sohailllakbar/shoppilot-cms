"use client";

import { emptyLink, hrefForLink, linkFromPath, type HeroLink, say } from "@shoppilot/shared";
import { PromoBanner } from "@shoppilot/shared/react";
import { useState } from "react";
import { FieldGrid, MoreSettings } from "../../../../../components/formParts";
import { PhotosField } from "../../../../../components/PhotosField";
import { Input, Select, Toggle } from "../../../../../components/simpleForm";
import { Panel } from "../../../../../dashboard/Panel";
import { here, isEasternHere } from "../../../../../lib/local";
import { LinkPicker } from "../../../../hero-kit/LinkPicker";
import { ButtonFields } from "../ButtonFields";
import { buttonProblem, choiceOf, optionsOf, wordsOf } from "../settingsOf";
import { PreviewHint, ShopBlockPage } from "../ShopBlockPage";

const kinds = [["overlay", "Words on a photo"], ["split", "Words beside a photo"], ["minimal", "Only words, on a soft colour"], ["picture", "A finished picture that has its own words"]] as const;
const places = [["left", "On the left"], ["center", "In the middle"], ["right", "On the right"]] as const;
const letters = [["light", "White"], ["dark", "Dark"]] as const;
const shades = [["medium", "Medium"], ["none", "None"], ["light", "Light"], ["dark", "Strong"]] as const;
const heights = [["standard", "Normal"], ["compact", "Low"], ["tall", "High"]] as const;
const buttons = [["solid", "Filled"], ["outline", "Only a border"], ["minimal", "A line under the words"]] as const;
const widths = [["full", "To the edges of the screen"], ["wide", "Wide"], ["contained", "Narrow"]] as const;
const middles = [["center", "The middle"], ["top", "The top"], ["bottom", "The bottom"], ["left", "The left side"], ["right", "The right side"]] as const;

type Choice<List extends ReadonlyArray<readonly [string, string]>> = List[number][0];
type BannerForm = {
  kind: Choice<typeof kinds>;
  image: string;
  phoneImage: string;
  /** What is in the picture, for people who cannot see it. */
  imageAlt: string;
  buttonText: string;
  link: HeroLink;
  secondText: string;
  secondLink: HeroLink;
  textPosition: Choice<typeof places>;
  textColor: Choice<typeof letters>;
  overlay: Choice<typeof shades>;
  height: Choice<typeof heights>;
  buttonStyle: Choice<typeof buttons>;
  width: Choice<typeof widths>;
  focalPoint: Choice<typeof middles>;
  newTab: boolean;
};

const emptyForm: BannerForm = { kind: "overlay", image: "", phoneImage: "", imageAlt: "", buttonText: "Shop now", link: linkFromPath("/products"), secondText: "", secondLink: emptyLink(), textPosition: "left", textColor: "light", overlay: "medium", height: "standard", buttonStyle: "solid", width: "full", focalPoint: "center", newTab: false };

export default function PromotionalBannerPage() {
  const [isPhotoUploading, setIsPhotoUploading] = useState(false);
  const [isPhonePhotoUploading, setIsPhonePhotoUploading] = useState(false);

  return (
    <ShopBlockPage<BannerForm>
      type="banner"
      standardTitle={`${here().feast} collection is here`}
      place={40}
      words={({ kind }) => (kind === "picture" ? "none" : "all")}
      isUploading={isPhotoUploading || isPhonePhotoUploading}
      empty={emptyForm}
      read={({ title, subtitle, description, image, buttonText, buttonLink, linkedBanner, settings }) => {
        // An older section can borrow its picture and words from a saved banner. Saving here makes them its own.
        const borrowed = linkedBanner && typeof linkedBanner === "object" ? linkedBanner : {};
        const saved = settings.bannerLayout;
        return {
          title: wordsOf(settings.headline) || borrowed.title || title,
          subtitle: subtitle || borrowed.subtitle || "",
          description: description || borrowed.description || "",
          kind: settings.preset === "image_only" ? "picture" : choiceOf(saved, kinds),
          image: image || borrowed.image || "",
          phoneImage: wordsOf(settings.mobileImage) || borrowed.mobileImage || "",
          imageAlt: wordsOf(settings.imageAlt),
          buttonText: buttonText || borrowed.buttonText || "",
          link: linkFromPath(buttonLink || borrowed.buttonLink || ""),
          secondText: wordsOf(settings.secondaryButtonText) || borrowed.secondaryButtonText || "",
          secondLink: linkFromPath(wordsOf(settings.secondaryButtonLink) || borrowed.secondaryButtonLink || ""),
          // "centered" is words on a photo, in the middle.
          textPosition: saved === "centered" ? "center" : choiceOf(settings.textPosition, places),
          textColor: choiceOf(settings.textColorMode, letters),
          overlay: choiceOf(settings.overlayStrength, shades),
          height: choiceOf(settings.bannerHeight, heights),
          buttonStyle: choiceOf(settings.buttonStyle, buttons),
          width: choiceOf(settings.sectionWidth, widths),
          focalPoint: choiceOf(settings.imageFocalPoint, middles),
          newTab: settings.openInNewTab === true
        };
      }}
      write={({ title, subtitle, description, kind, image, phoneImage, imageAlt, buttonText, link, secondText, secondLink, textPosition, textColor, overlay, height, buttonStyle, width, focalPoint, newTab }) => {
        const isPicture = kind === "picture";
        const goesTo = (words: string, target: HeroLink) => (isPicture || words.trim() ? (hrefForLink(target) ?? "") : "");
        return {
          title: title.trim() || imageAlt.trim() || "Banner",
          subtitle: subtitle.trim(),
          description: description.trim(),
          image,
          linkedBanner: null,
          layout: kind === "split" ? "split" : kind === "minimal" ? "compact" : "full_bleed",
          buttonText: buttonText.trim(),
          buttonLink: goesTo(buttonText, link),
          settings: {
            preset: isPicture ? "image_only" : "custom",
            headline: title.trim(),
            mobileImage: phoneImage,
            imageAlt: imageAlt.trim(),
            secondaryButtonText: secondText.trim(),
            secondaryButtonLink: secondText.trim() ? goesTo(secondText, secondLink) : "",
            bannerLayout: isPicture ? "overlay" : kind,
            textPosition,
            textColorMode: textColor,
            overlayStrength: overlay,
            bannerHeight: height,
            buttonStyle,
            sectionWidth: width,
            imageFocalPoint: focalPoint,
            openInNewTab: newTab
          }
        };
      }}
      problemOf={({ title, kind, image, imageAlt, buttonText, link, secondText, secondLink }) => {
        if (kind !== "minimal" && !image) return "Please add a photo.";
        if (kind === "picture") return !imageAlt.trim() ? "Please write what the picture says." : link.type !== "none" && !hrefForLink(link) ? "Please choose where the picture goes." : "";
        return !title.trim() ? "Please write the title." : buttonProblem(buttonText, link) || buttonProblem(secondText, secondLink);
      }}
      preview={({ title, subtitle, description, kind, image, phoneImage, imageAlt, buttonText, link, secondText, secondLink, ...look }, device) =>
        image || kind === "minimal" ? (
          <PromoBanner
            previewDevice={device}
            scopeKey="preview"
            layout={kind === "picture" ? "overlay" : kind}
            imageOnly={kind === "picture"}
            sectionWidth={look.width}
            height={look.height}
            textPosition={look.textPosition}
            overlay={look.overlay}
            textColor={look.textColor}
            buttonStyle={look.buttonStyle}
            focalPoint={look.focalPoint}
            image={image}
            mobileImage={phoneImage}
            imageAlt={imageAlt}
            eyebrow={subtitle.trim()}
            headline={title.trim() || "Your title"}
            description={description.trim()}
            primaryText={buttonText.trim()}
            primaryLink={hrefForLink(link) ?? "#"}
            secondaryText={secondText.trim()}
            secondaryLink={hrefForLink(secondLink) ?? "#"}
          />
        ) : (
          <PreviewHint>Add a photo to see your banner here.</PreviewHint>
        )
      }
    >
      {(form, change) => {
        const isPicture = form.kind === "picture";
        const isOnPhoto = form.kind === "overlay";
        const links = [form.link, form.secondLink];
        return (
          <>
            <Panel title="Your banner">
              <div className="space-y-5 p-4 sm:p-5">
                <Select label="What kind" value={form.kind} onChange={(kind) => change({ kind: kind as BannerForm["kind"] })} options={optionsOf(kinds)} />
                {form.kind === "minimal" ? null : (
                  <>
                    <PhotosField single look="wide" label={isPicture ? "Picture" : "Photo"} hint={isPicture ? "It is shown whole. 1920 by 640 is a good size." : "A wide photo, 1920 by 800 or larger."} value={form.image ? [form.image] : []} onChange={([image = ""]) => change({ image })} onUploadingChange={setIsPhotoUploading} />
                    <PhotosField single label={isPicture ? "Picture for phones" : "Photo for phones"} hint={isPicture ? "The words of a wide picture get very small on a phone. A square or tall one is much easier to read." : "You can leave this out. Without it, phones show a part of the wide photo."} value={form.phoneImage ? [form.phoneImage] : []} onChange={([phoneImage = ""]) => change({ phoneImage })} onUploadingChange={setIsPhonePhotoUploading} />
                  </>
                )}
                {isPicture ? <Input label="What the picture says" hint="Google reads this, and so do people who cannot see the picture." placeholder={`${here().feast} sale, 20% off all ${isEasternHere() ? "kurtas" : "dresses"}`} value={form.imageAlt} onChange={(imageAlt) => change({ imageAlt: imageAlt.slice(0, 180) })} /> : null}
              </div>
            </Panel>
            {isPicture ? (
              <Panel title="Where it goes" hint="When somebody taps the picture.">
                <div className="p-4 sm:p-5"><LinkPicker link={form.link} onChange={(link) => change({ link })} /></div>
              </Panel>
            ) : (
              <Panel title="Buttons" hint="One is best. You can leave both out.">
                <div className="space-y-5 p-4 sm:p-5">
                  <ButtonFields placeholder="Shop now" words={form.buttonText} link={form.link} onChange={({ words, link }) => change({ ...(words === undefined ? {} : { buttonText: words }), ...(link ? { link } : {}) })} />
                  <ButtonFields label="Words on a second button" placeholder="Learn more" words={form.secondText} link={form.secondLink} onChange={({ words, link }) => change({ ...(words === undefined ? {} : { secondText: words }), ...(link ? { secondLink: link } : {}) })} />
                </div>
              </Panel>
            )}
            {isPicture ? null : (
              <Panel title="Look">
                <FieldGrid>
                  {form.kind === "minimal" ? null : <Select label="Words" value={form.textPosition} onChange={(textPosition) => change({ textPosition: textPosition as BannerForm["textPosition"] })} options={optionsOf(places)} />}
                  {isOnPhoto ? (
                    <>
                      <Select label={say("Colour of the words")} value={form.textColor} onChange={(textColor) => change({ textColor: textColor as BannerForm["textColor"] })} options={optionsOf(letters)} />
                      <Select label={form.textColor === "light" ? "Dark shade on the photo" : "White shade on the photo"} hint="It makes the words easy to read." value={form.overlay} onChange={(overlay) => change({ overlay: overlay as BannerForm["overlay"] })} options={optionsOf(shades)} />
                    </>
                  ) : null}
                  {form.kind === "split" ? null : <Select label="Height" value={form.height} onChange={(height) => change({ height: height as BannerForm["height"] })} options={optionsOf(heights)} />}
                  <Select label="First button" value={form.buttonStyle} onChange={(buttonStyle) => change({ buttonStyle: buttonStyle as BannerForm["buttonStyle"] })} options={optionsOf(buttons)} />
                </FieldGrid>
              </Panel>
            )}
            <MoreSettings title="Small details">
              <Select label="Width" value={form.width} onChange={(width) => change({ width: width as BannerForm["width"] })} options={optionsOf(widths)} />
              {isPicture || form.kind === "minimal" ? null : <Select label="Keep in the picture" hint="When the photo is cut to fit." value={form.focalPoint} onChange={(focalPoint) => change({ focalPoint: focalPoint as BannerForm["focalPoint"] })} options={optionsOf(middles)} />}
              {links.some(({ type }) => type === "custom") ? <Toggle label="Open another website in a new tab" checked={form.newTab} onChange={(newTab) => change({ newTab })} /> : null}
            </MoreSettings>
          </>
        );
      }}
    </ShopBlockPage>
  );
}
