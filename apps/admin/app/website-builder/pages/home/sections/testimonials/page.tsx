"use client";

import { ReviewWall, type ReviewWallItem } from "@shoppilot/shared/react";
import { linkFromPath, hrefForLink, type HeroLink } from "@shoppilot/shared";
import { FieldGrid } from "../../../../../components/formParts";
import { Select } from "../../../../../components/simpleForm";
import { Panel } from "../../../../../dashboard/Panel";
import { useData } from "../../../../../lib/useData";
import { ButtonFields } from "../ButtonFields";
import { buttonProblem, choiceOf, optionsOf, titlePlaces, type TitlePlace } from "../settingsOf";
import { PreviewHint, ShopBlockPage } from "../ShopBlockPage";

const standardTitle = "What our customers say";
const motions = [["float", "Side by side"], ["marquee", "One row that moves by itself"], ["showcase", "Two rows that move by themselves"]] as const;
const tones = [["light", "White"], ["warm", "Soft and warm"], ["dark", "Dark"]] as const;
const sizes = [["cards", "Normal"], ["editorial", "Large words"], ["compact", "Small"]] as const;
const speeds = [["normal", "Normal"], ["slow", "Slow"], ["fast", "Fast"]] as const;
const limits = [["6", "6"], ["2", "2"], ["3", "3"], ["4", "4"], ["5", "5"]] as const;

type ReviewsForm = { size: (typeof sizes)[number][0]; motion: (typeof motions)[number][0]; tone: (typeof tones)[number][0]; speed: (typeof speeds)[number][0]; most: string; titlePlace: TitlePlace; buttonText: string; link: HeroLink };
type Review = { _id: string; customerName?: string; rating: number; title?: string; comment?: string; product?: { name: string; images?: string[] } | string | null };

export default function ReviewsSectionPage() {
  const { data } = useData<{ reviews: Review[] }>("/api/reviews/testimonials?limit=6");
  const items = (data?.reviews ?? []).flatMap((review): ReviewWallItem[] => {
    const text = review.comment?.trim() || review.title?.trim();
    const product = typeof review.product === "object" ? review.product : null;
    return text ? [{ id: review._id, name: review.customerName?.trim() || "Customer", rating: review.rating, title: review.title?.trim(), text, product: product ? { name: product.name, href: "#", photo: product.images?.[0] } : null }] : [];
  });

  return (
    <ShopBlockPage<ReviewsForm>
      type="reviews"
      standardTitle={standardTitle}
      place={999}
      automatic="reviews"
      empty={{ size: "cards", motion: "float", tone: "light", speed: "normal", most: "6", titlePlace: "center", buttonText: "", link: linkFromPath("") }}
      read={({ settings, description, buttonText, buttonLink }) => ({
        size: choiceOf(settings.testimonialLayout, sizes, "editorial"),
        // "static" is the same row without the soft appearing.
        motion: settings.testimonialMotion === "static" ? "float" : choiceOf(settings.testimonialMotion, motions, "showcase"),
        tone: choiceOf(settings.testimonialTone, tones, "warm"),
        speed: choiceOf(settings.testimonialSpeed, speeds),
        most: choiceOf(settings.testimonialLimit, limits),
        titlePlace: choiceOf(settings.headingAlign, titlePlaces),
        buttonText,
        link: linkFromPath(buttonLink),
        description: settings.showDescription === false ? "" : description
      })}
      write={({ title, size, motion, tone, speed, most, titlePlace, buttonText, link }) => ({
        title: title.trim() || standardTitle,
        dataSource: "reviews",
        layout: size === "compact" ? "compact" : "grid",
        buttonText: buttonText.trim(),
        buttonLink: buttonText.trim() ? (hrefForLink(link) ?? "") : "",
        settings: { testimonialLayout: size, testimonialMotion: motion, testimonialTone: tone, testimonialSpeed: speed, testimonialLimit: Number(most), headingAlign: titlePlace, showDescription: true }
      })}
      problemOf={({ buttonText, link }) => buttonProblem(buttonText, link)}
      preview={({ title, subtitle, description, size, motion, tone, speed, most, titlePlace, buttonText }) =>
        items.length ? (
          <ReviewWall isPreview heading={{ title: title.trim() || standardTitle, eyebrow: subtitle.trim(), description: description.trim(), align: titlePlace }} items={items} look={{ layout: size, motion, tone, speed, limit: Number(most) }} buttonText={buttonText.trim()} buttonLink={buttonText.trim() ? "#" : ""} />
        ) : (
          <PreviewHint>{data ? "You have no review with words yet. Until then, your customers do not see this part." : "Loading…"}</PreviewHint>
        )
      }
    >
      {(form, change) => (
        <>
          <Panel title="Which reviews" hint="Your best ones with words come first. You decide which reviews your store shows." link={["Your reviews", "/reviews"]}>
            <div className="p-4 sm:max-w-xs sm:p-5"><Select label="How many at most" value={form.most} onChange={(most) => change({ most })} options={optionsOf(limits).sort(([first], [second]) => Number(first) - Number(second))} /></div>
          </Panel>
          <Panel title="Look">
            <FieldGrid>
              <Select label="On a computer" hint={form.motion === "float" ? "On a phone, people swipe through them." : "They move from four reviews on. On a phone, people swipe through them."} value={form.motion} onChange={(motion) => change({ motion: motion as ReviewsForm["motion"] })} options={optionsOf(motions)} />
              {form.motion === "float" ? null : <Select label="How fast" value={form.speed} onChange={(speed) => change({ speed: speed as ReviewsForm["speed"] })} options={optionsOf(speeds)} />}
              <Select label="Background" value={form.tone} onChange={(tone) => change({ tone: tone as ReviewsForm["tone"] })} options={optionsOf(tones)} />
              <Select label="Size" value={form.size} onChange={(size) => change({ size: size as ReviewsForm["size"] })} options={optionsOf(sizes)} />
              <Select label="Title" value={form.titlePlace} onChange={(titlePlace) => change({ titlePlace: titlePlace as TitlePlace })} options={optionsOf(titlePlaces)} />
            </FieldGrid>
          </Panel>
          <Panel title="Button" hint="You can leave this out.">
            <div className="p-4 sm:p-5"><ButtonFields placeholder="See all products" words={form.buttonText} link={form.link} onChange={({ words, link }) => change({ ...(words === undefined ? {} : { buttonText: words }), ...(link ? { link } : {}) })} /></div>
          </Panel>
        </>
      )}
    </ShopBlockPage>
  );
}
