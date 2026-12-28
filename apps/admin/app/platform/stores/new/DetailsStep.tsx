import { storeLook, storeType } from "@shoppilot/shared";
import { useState } from "react";
import { Input, Select, Toggle } from "../../../components/simpleForm";
import { Panel } from "../../../dashboard/Panel";
import { addressOfStore } from "../../../lib/storefront";
import { LookPicture } from "../../../website-builder/look/LookPicture";
import { addressOf, toAddress, type Kit, type Kits, type Problems, type Wish } from "./wish";

type DetailsStepProps = { kit: Kit; countries: Kits["countries"]; wish: Wish; problems: Problems; onChange: (changes: Partial<Wish>) => void; onStep: (step: number) => void };

const linkClass = "min-h-11 px-2 text-sm font-semibold text-emerald-400 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400";

export function DetailsStep({ kit, countries, wish, problems, onChange, onStep }: DetailsStepProps) {
  // The address follows the name until somebody writes their own.
  const [isOwnAddress, setIsOwnAddress] = useState(Boolean(wish.slug) && wish.slug !== addressOf(wish.name));
  const address = addressOfStore(addressOf(wish.slug) || "your-shop", "")?.replace(/^https?:\/\//, "");
  const choices: Array<[label: string, value: string, step: number]> = [["Sells", storeType(kit.type).name, 0], ["Look", storeLook(wish.look).name, 1]];

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 space-y-6">
        <Panel title="The shop">
          <div className="grid gap-5 p-4 sm:grid-cols-2 sm:p-5">
            <Input label="Name" value={wish.name} problem={problems.name} placeholder="Amber House" onChange={(name) => onChange({ name, ...(isOwnAddress ? {} : { slug: addressOf(name) }) })} />
            <Input
              label="Web address"
              value={wish.slug}
              problem={problems.slug}
              hint={address ? `Shoppers type ${address}. It cannot be changed later.` : "One short word. It cannot be changed later."}
              onChange={(text) => {
                setIsOwnAddress(Boolean(text));
                onChange({ slug: toAddress(text) });
              }}
            />
            <Select label="Country" hint="For the money and the clock. Not in the list? Take a similar one, and change it later in Settings." value={wish.country} onChange={(country) => onChange({ country })} options={countries.map(({ country, currency }) => [country, `${country} (${currency})`])} />
            <Input label="Phone or WhatsApp" hint="Not needed now. Shoppers see it, with a WhatsApp button." value={wish.phone} onChange={(phone) => onChange({ phone })} />
            <Input label="Email for shoppers" type="email" hint="Not needed now. Messages and new orders go to it." value={wish.email} problem={problems.email} onChange={(email) => onChange({ email })} />
          </div>
        </Panel>
        <Panel title="The owner" hint="This person runs the shop. We make a password for them.">
          <div className="grid gap-5 p-4 sm:grid-cols-2 sm:p-5">
            <Input label="Name of the owner" value={wish.ownerName} problem={problems.ownerName} onChange={(ownerName) => onChange({ ownerName })} />
            <Input label="Email of the owner" type="email" autoComplete="off" hint="They sign in with it. Shoppers never see it." value={wish.ownerEmail} problem={problems.ownerEmail} onChange={(ownerEmail) => onChange({ ownerEmail })} />
          </div>
        </Panel>
        <details className="group rounded-3xl border border-zinc-800 bg-zinc-950">
          <summary className="flex min-h-14 cursor-pointer items-center px-4 text-sm font-semibold text-zinc-300 transition hover:text-strong sm:px-5">More choices</summary>
          <div className="grid gap-5 border-t border-zinc-800 p-4 sm:grid-cols-2 sm:p-5">
            <Select label="Plan" hint="Sample products do not count." value={wish.plan} onChange={(plan) => onChange({ plan: plan as Wish["plan"] })} options={[["free", "Free: 25 products, 2 people"], ["starter", "Starter: 200 products, 5 people"], ["pro", "Pro: no limits"]]} />
            <div>
              <Toggle label="Show it at once" checked={wish.isOpenAtOnce} onChange={(isOpenAtOnce) => onChange({ isOpenAtOnce })} />
              <p className="mt-1.5 text-sm leading-6 text-zinc-400">{wish.isOpenAtOnce ? "Everybody with the address can look at it. Nobody can order yet." : "Nobody can open the shop, and its owner cannot sign in, until you switch it on under Client stores."}</p>
            </div>
          </div>
        </details>
      </div>

      <section aria-label="What you have chosen" className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 xl:sticky xl:top-6">
        <LookPicture dress={{ ...wish, storeLook: wish.look }} storeName={wish.name.trim() || "Your shop"} photos={kit.products} />
        <dl className="divide-y divide-zinc-800 border-t border-zinc-800 px-4">
          {choices.map(([label, value, step]) => (
            <div key={label} className="flex min-h-14 items-center gap-3">
              <dt className="w-14 shrink-0 text-sm text-zinc-400">{label}</dt>
              <dd className="flex min-w-0 flex-1 items-center justify-between gap-2 text-sm font-semibold text-strong">
                {value}
                <button type="button" aria-label={`Change: ${label}`} onClick={() => onStep(step)} className={linkClass}>Change</button>
              </dd>
            </div>
          ))}
        </dl>
        <p className="border-t border-zinc-800 p-4 text-sm leading-6 text-zinc-400">It starts with {kit.productCount} sample products, a finished home page, pages and questions. The owner puts their own things in, and takes the samples away with one button.</p>
      </section>
    </div>
  );
}
