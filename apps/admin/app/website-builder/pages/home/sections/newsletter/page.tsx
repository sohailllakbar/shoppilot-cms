"use client";

import { NewsletterBand } from "@shoppilot/shared/react";
import { FieldGrid, MoreSettings } from "../../../../../components/formParts";
import { Input, Select } from "../../../../../components/simpleForm";
import { Panel } from "../../../../../dashboard/Panel";
import { toneOptions } from "../blockWords";
import { choiceOf, optionsOf, wordsOf } from "../settingsOf";
import { ShopBlockPage } from "../ShopBlockPage";

const standardTitle = "Be the first to know";
const standardPlaceholder = "Your email address";
const layouts = [["editorial", "In the middle"], ["split", "Words on the left, the box on the right"], ["minimal", "Small"]] as const;
const tones = toneOptions as Array<["light" | "soft" | "dark", string]>;

type NewsletterForm = { layout: (typeof layouts)[number][0]; tone: "light" | "soft" | "dark"; incentive: string; privacy: string; placeholder: string; submitText: string };

export default function NewsletterSectionPage() {
  return (
    <ShopBlockPage<NewsletterForm>
      type="newsletter"
      standardTitle={standardTitle}
      place={1000}
      automatic="newsletter"
      empty={{ layout: "editorial", tone: "dark", incentive: "", privacy: "No spam. Only news from our shop.", placeholder: standardPlaceholder, submitText: "Subscribe" }}
      read={({ settings, buttonText }) => ({
        layout: choiceOf(settings.newsletterLayout, layouts),
        tone: choiceOf(settings.newsletterTone, tones, "dark"),
        incentive: settings.showIncentive === false ? "" : wordsOf(settings.incentiveText),
        privacy: wordsOf(settings.privacyText),
        placeholder: wordsOf(settings.emailPlaceholder) || standardPlaceholder,
        submitText: wordsOf(settings.submitButtonText) || buttonText || "Subscribe"
      })}
      write={({ title, layout, tone, incentive, privacy, placeholder, submitText }) => ({
        title: title.trim() || standardTitle,
        layout: layout === "split" ? "split" : layout === "minimal" ? "compact" : "full_bleed",
        buttonText: submitText.trim() || "Subscribe",
        settings: { newsletterLayout: layout, newsletterTone: tone, incentiveText: incentive.trim(), showIncentive: Boolean(incentive.trim()), privacyText: privacy.trim(), emailPlaceholder: placeholder.trim() || standardPlaceholder, submitButtonText: submitText.trim() || "Subscribe" }
      })}
      problemOf={() => ""}
      preview={({ title, subtitle, description, layout, tone, incentive, privacy, placeholder, submitText }, device) => (
        <NewsletterBand
          eyebrow={subtitle.trim()}
          title={title.trim() || standardTitle}
          description={description.trim() || "New arrivals and private offers, sent with care."}
          incentive={incentive.trim()}
          privacy={privacy.trim() || "No spam. Only news from our shop."}
          layout={layout}
          tone={tone}
          form={<FormPicture isWide={device !== "mobile"} isDark={tone === "dark"} placeholder={placeholder.trim() || standardPlaceholder} submitText={submitText.trim() || "Subscribe"} />}
        />
      )}
    >
      {(form, change) => (
        <>
          <Panel title="The box" link={["Who signed up", "/newsletter"]}>
            <FieldGrid>
              <Input label="Words on the button" placeholder="Subscribe" value={form.submitText} onChange={(submitText) => change({ submitText: submitText.slice(0, 24) })} />
              <Input label="A reason to sign up" hint="Only what is true, such as: We write once a month. You can leave this empty." value={form.incentive} onChange={(incentive) => change({ incentive: incentive.slice(0, 120) })} />
            </FieldGrid>
          </Panel>
          <Panel title="Look">
            <FieldGrid>
              <Select label="Background" value={form.tone} onChange={(tone) => change({ tone: tone as NewsletterForm["tone"] })} options={optionsOf(toneOptions)} />
              <Select label="On a computer" value={form.layout} onChange={(layout) => change({ layout: layout as NewsletterForm["layout"] })} options={optionsOf(layouts)} />
            </FieldGrid>
          </Panel>
          <MoreSettings title="Small words">
            <Input label="In the empty box" value={form.placeholder} onChange={(placeholder) => change({ placeholder: placeholder.slice(0, 40) })} />
            <Input label="Below the box" value={form.privacy} onChange={(privacy) => change({ privacy: privacy.slice(0, 120) })} />
          </MoreSettings>
        </>
      )}
    </ShopBlockPage>
  );
}

/** A picture of the form: the real one would sign people up. */
function FormPicture({ isWide, isDark, placeholder, submitText }: { isWide: boolean; isDark: boolean; placeholder: string; submitText: string }) {
  const part = { display: "flex", alignItems: "center", minHeight: 52, borderRadius: "var(--radius-control)", fontSize: 14 } as const;
  return (
    <div style={{ display: "grid", gap: 8, gridTemplateColumns: isWide ? "minmax(0,1fr) auto" : "1fr", textAlign: "left" }}>
      <span style={{ ...part, padding: "0 16px", border: "1px solid #cbd5e1", background: "#ffffff", color: "#64748b" }}>{placeholder}</span>
      <span style={{ ...part, justifyContent: "center", padding: "0 24px", borderRadius: "var(--radius-button)", fontWeight: 600, background: isDark ? "#ffffff" : "rgb(var(--brand))", color: isDark ? "#111827" : "rgb(var(--on-brand))" }}>{submitText}</span>
    </div>
  );
}
