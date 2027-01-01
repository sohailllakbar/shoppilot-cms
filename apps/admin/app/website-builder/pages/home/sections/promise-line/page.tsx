"use client";

import { mostPromises, promiseIcons, readPromiseLine, type PromiseIcon, type PromiseLineSettings } from "@shoppilot/shared";
import { PromiseLine } from "@shoppilot/shared/react";
import { FieldGrid } from "../../../../../components/formParts";
import { Input, Select } from "../../../../../components/simpleForm";
import { Panel } from "../../../../../dashboard/Panel";
import { here } from "../../../../../lib/local";
import { toneOptions } from "../blockWords";
import { optionsOf } from "../settingsOf";
import { ListEditor } from "../ListEditor";
import { PreviewHint, ShopBlockPage } from "../ShopBlockPage";

const icons: Array<[string, string]> = [["none", "No picture"], ...Object.entries(promiseIcons).map(([key, { name }]): [string, string] => [key, name])];

export default function PromiseLinePage() {
  return (
    <ShopBlockPage<PromiseLineSettings>
      type="promise_line"
      standardTitle=""
      words="none"
      place={5}
      empty={{ items: [{ text: "Pay when it arrives", icon: "cash" }, { text: "Easy returns", icon: "returns" }, { text: "Questions? Write to us on WhatsApp", icon: "chat" }], tone: "soft", speed: "normal" }}
      read={(section) => readPromiseLine(section.settings)}
      write={({ items, tone, speed }) => ({ settings: { items: items.map(({ text, icon }) => ({ text: text.trim(), icon })), tone, speed } })}
      problemOf={({ items }) => (!items.length ? "Please write a promise." : items.some((item) => !item.text.trim()) ? "Please write something in every line, or remove it." : "")}
      preview={(form) => (form.items.some((item) => item.text.trim()) ? <PromiseLine {...form} /> : <PreviewHint>Write a promise to see it here.</PreviewHint>)}
    >
      {({ items, tone, speed }, change) => (
        <>
          <Panel title="Your promises" hint="Write only what your shop really does. Customers remember it.">
            <ListEditor<PromiseLineSettings["items"][number]> items={items} most={mostPromises} one="promise" empty={{ text: "", icon: "none" }} onChange={(next) => change({ items: next })}>
              {(item, changeItem) => (
                <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_180px]">
                  <Input label="Words" placeholder={`Free delivery in ${here().cities[0]}`} value={item.text} onChange={(text) => changeItem({ text: text.slice(0, 70) })} />
                  <Select label="Small picture" value={item.icon} onChange={(icon) => changeItem({ icon: icon as PromiseIcon })} options={icons} />
                </div>
              )}
            </ListEditor>
          </Panel>
          <Panel title="Look">
            <FieldGrid>
              <Select label="Background" value={tone} onChange={(value) => change({ tone: value as PromiseLineSettings["tone"] })} options={optionsOf(toneOptions)} />
              <Select label="How fast it moves" hint="It stands still for people who switched off movement." value={speed} onChange={(value) => change({ speed: value as PromiseLineSettings["speed"] })} options={[["slow", "Slow"], ["normal", "Normal"], ["fast", "Fast"]]} />
            </FieldGrid>
          </Panel>
        </>
      )}
    </ShopBlockPage>
  );
}
