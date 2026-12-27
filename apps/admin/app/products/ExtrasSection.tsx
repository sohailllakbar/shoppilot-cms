"use client";

import type { StoreType } from "@shoppilot/shared";
import { useState, type ReactNode } from "react";
import { PhotosField } from "../components/PhotosField";
import { ProductPhoto, ProductPicker } from "../components/ProductPicker";
import { Area, Input, RowButton, Toggle } from "../components/simpleForm";
import { maxPhotoRows, maxTogether, type ProductForm } from "./productData";

type Part = "goesWith" | "personalText" | "photoStory" | "beforeAfter";
type Form = Pick<ProductForm, Part>;

const emptyRow = { image: "", title: "", text: "" };
const emptyText = { label: "", hint: "", maxLength: "20", isRequired: false };

/** Parts of the page that help some products a lot and most products not at all. Closed until the owner wants one. */
export function ExtrasSection({ type, form, onChange }: { type: StoreType; form: Form; onChange: (patch: Partial<Form>) => void }) {
  const [opened, setOpened] = useState<Part[]>([]);
  const [isPicking, setIsPicking] = useState(false);
  const parts: Array<{ id: Part; name: string; text: string; isUsed: boolean; empty: Partial<Form>; start?: Partial<Form>; body: ReactNode }> = [
    {
      id: "goesWith",
      name: "Products that go with it",
      text: `They stand below the buy button, under the title "${type.togetherTitle}".`,
      isUsed: form.goesWith.length > 0,
      empty: { goesWith: [] },
      body: (
        <>
          {form.goesWith.length ? (
            <ul className="space-y-2">
              {form.goesWith.map((product) => (
                <li key={product._id} className="flex items-center gap-3 rounded-xl border border-zinc-800 p-2 pr-3">
                  <ProductPhoto product={product} />
                  <span className="min-w-0 flex-1 break-words text-sm font-semibold text-white">{product.name}{product.isActive ? null : <span className="block font-normal text-amber-300">Hidden in your store, so shoppers do not see it here</span>}</span>
                  <RowButton danger onClick={() => onChange({ goesWith: form.goesWith.filter((item) => item !== product) })}>Remove</RowButton>
                </li>
              ))}
            </ul>
          ) : null}
          {form.goesWith.length >= maxTogether ? (
            <p className="text-sm text-zinc-400">This is the most that fits. Remove one to add another.</p>
          ) : form.goesWith.length && !isPicking ? (
            <RowButton onClick={() => setIsPicking(true)}>Add another product</RowButton>
          ) : (
            <ProductPicker label="Choose products" chosenIds={form.goesWith.map(({ _id }) => _id)} onPick={({ _id, name, images, isActive }) => { setIsPicking(true); onChange({ goesWith: [...form.goesWith, { _id, name, images, isActive }] }); }} />
          )}
        </>
      )
    },
    {
      id: "personalText",
      name: "The buyer writes something",
      text: "For a name on a ring, a greeting card, or a number on a shirt. You see the text in the order.",
      isUsed: Boolean(form.personalText),
      empty: { personalText: null },
      start: { personalText: emptyText },
      body: form.personalText ? (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            <Input label="What do they write?" placeholder="For example: Engraving" value={form.personalText.label} onChange={(label) => onChange({ personalText: { ...form.personalText!, label: label.slice(0, 40) } })} />
            <Input numeric label="How many letters fit?" hint="Spaces count too." value={form.personalText.maxLength} onChange={(maxLength) => onChange({ personalText: { ...form.personalText!, maxLength } })} />
          </div>
          <Input label="A short hint (optional)" placeholder="For example: A name or a date" value={form.personalText.hint} onChange={(hint) => onChange({ personalText: { ...form.personalText!, hint: hint.slice(0, 160) } })} />
          <Toggle label="Every buyer must write something" checked={form.personalText.isRequired} onChange={(isRequired) => onChange({ personalText: { ...form.personalText!, isRequired } })} />
        </>
      ) : null
    },
    {
      id: "photoStory",
      name: "Photos with a text beside them",
      text: "Large photos below the product, each with a few words: how it is made, or what makes it special.",
      isUsed: form.photoStory.length > 0,
      empty: { photoStory: [] },
      start: { photoStory: [emptyRow] },
      body: (
        <>
          {form.photoStory.map((row, index) => {
            const change = (patch: Partial<typeof row>) => onChange({ photoStory: form.photoStory.map((item, at) => (at === index ? { ...item, ...patch } : item)) });
            return (
              <div key={index} className="grid gap-5 rounded-2xl border border-zinc-800 p-4 sm:grid-cols-2">
                <PhotosField single label={`Photo ${index + 1}`} value={row.image ? [row.image] : []} onChange={([image = ""]) => change({ image })} />
                <div className="space-y-5">
                  <Input label="Title" placeholder="For example: Made by hand" value={row.title} onChange={(title) => change({ title: title.slice(0, 120) })} />
                  <Area label="Text" value={row.text} onChange={(text) => change({ text: text.slice(0, 1000) })} />
                  {form.photoStory.length > 1 ? <RowButton danger onClick={() => onChange({ photoStory: form.photoStory.filter((_, at) => at !== index) })}>Remove this one</RowButton> : null}
                </div>
              </div>
            );
          })}
          {form.photoStory.length < maxPhotoRows ? <RowButton onClick={() => onChange({ photoStory: [...form.photoStory, emptyRow] })}>Add another photo with a text</RowButton> : null}
        </>
      )
    },
    {
      id: "beforeAfter",
      name: "Before and after",
      text: "Two photos on top of each other. Shoppers pull the line to compare them. Use your own photos, from the same place and in the same light.",
      isUsed: Boolean(form.beforeAfter),
      empty: { beforeAfter: null },
      start: { beforeAfter: { before: "", after: "", note: "" } },
      body: form.beforeAfter ? (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            <PhotosField single label="Before" value={form.beforeAfter.before ? [form.beforeAfter.before] : []} onChange={([before = ""]) => onChange({ beforeAfter: { ...form.beforeAfter!, before } })} />
            <PhotosField single label="After" value={form.beforeAfter.after ? [form.beforeAfter.after] : []} onChange={([after = ""]) => onChange({ beforeAfter: { ...form.beforeAfter!, after } })} />
          </div>
          <Input label="One sentence about it (optional)" placeholder="For example: The same person, after eight weeks" value={form.beforeAfter.note} onChange={(note) => onChange({ beforeAfter: { ...form.beforeAfter!, note: note.slice(0, 200) } })} />
        </>
      ) : null
    }
  ];
  const isOpen = ({ id, isUsed }: (typeof parts)[number]) => isUsed || opened.includes(id);
  const closed = parts.filter((part) => !isOpen(part));

  return (
    <div className="space-y-6">
      {parts.filter(isOpen).map((part) => (
        <div key={part.id} role="group" aria-label={part.name} className="space-y-5 border-b border-zinc-800 pb-6 last:border-0 last:pb-0">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h3 className="text-base font-semibold text-white">{part.name}</h3>
              <p className="mt-1 text-sm leading-6 text-zinc-400">{part.text}</p>
            </div>
            <RowButton
              danger
              onClick={() => {
                setOpened((current) => current.filter((id) => id !== part.id));
                if (part.isUsed) onChange(part.empty);
              }}
            >
              {part.isUsed ? "Remove" : "Close"}
            </RowButton>
          </div>
          {part.body}
        </div>
      ))}
      {closed.length ? (
        <div className="flex flex-wrap gap-2">
          {closed.map((part) => (
            <button
              key={part.id}
              type="button"
              onClick={() => {
                setOpened((current) => [...current, part.id]);
                if (part.start) onChange(part.start);
              }}
              className="min-h-11 rounded-full border border-zinc-700 px-4 text-left text-sm text-zinc-300 transition hover:border-emerald-500 hover:text-white"
            >
              + {part.name}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
