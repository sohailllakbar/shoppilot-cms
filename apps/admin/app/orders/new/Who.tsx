"use client";

import { say } from "@shoppilot/shared";
import { History } from "lucide-react";
import { useDeferredValue, useState } from "react";
import { Input } from "../../components/simpleForm";
import { useData } from "../../lib/useData";
import type { Draft, KnownPerson } from "./byHand";

type WhoProps = { draft: Draft; problems: { phone?: string; name?: string }; onChange: (changes: Partial<Draft>) => void };

/** Phone and name. Somebody who ordered before is filled in with one tap. */
export function Who({ draft, problems, onChange }: WhoProps) {
  // Only what is typed asks, so a picked person does not open the list again.
  const [typed, setTyped] = useState("");
  const [picked, setPicked] = useState("");
  const [cameBack, setCameBack] = useState(0);
  const words = useDeferredValue(typed.trim());
  const isEnough = words.replace(/[\s+().-]/g, "").length >= 3;
  const { data } = useData<{ people: KnownPerson[] }>(isEnough ? `/api/orders/by-hand/people?search=${encodeURIComponent(words)}` : null);
  const people = isEnough ? data?.people ?? [] : [];

  const type = (changes: Partial<Draft>, text: string) => {
    onChange(changes);
    setTyped(text);
    setPicked("");
    setCameBack(0);
  };
  const pick = ({ name, phone, email, country, address, city, region, postcode, addressCode, cameBack: back = 0 }: KnownPerson) => {
    onChange({ name, phone, email, ...(address ? { country, address, city, region, postcode, addressCode } : {}) });
    setTyped("");
    setPicked(name.trim().split(/\s+/)[0] ?? "");
    setCameBack(back);
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div data-field="phone"><Input label="Phone" type="tel" value={draft.phone} onChange={(phone) => type({ phone }, phone)} autoComplete="off" problem={problems.phone} /></div>
        <div data-field="name"><Input label="Name" value={draft.name} onChange={(name) => type({ name }, name)} autoComplete="off" problem={problems.name} /></div>
      </div>
      <div aria-live="polite">
        {people.length ? (
          <div className="overflow-hidden rounded-2xl border border-emerald-500/40">
            <p className="flex items-center gap-2 bg-emerald-500/10 px-4 py-2 text-sm font-semibold text-emerald-300"><History aria-hidden="true" className="h-4 w-4 shrink-0" />Ordered before. Tap to fill in.</p>
            <ul className="divide-y divide-zinc-800">
              {people.map((person) => (
                <li key={person.key}>
                  <button type="button" onClick={() => pick(person)} className="block min-h-14 w-full px-4 py-2 text-left transition hover:bg-zinc-900 focus-visible:bg-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-300">
                    <span className="block break-words text-sm font-semibold leading-6 text-strong">{person.name}</span>
                    <span className="block break-words text-sm leading-6 text-zinc-400">{[person.phone, person.city, `${person.orders} ${person.orders === 1 ? "order" : "orders"}`].filter(Boolean).join(" · ")}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : picked ? <p className="text-sm leading-6 text-emerald-300">Filled in from the last order. Please ask {picked} whether the address is still right.</p> : null}
        {cameBack ? <p className="mt-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm leading-6 text-amber-100">{cameBack === 1 ? say("A parcel") : say`${cameBack} parcels`} of theirs came back before. You may want to ask for a part in advance. Only you and your team see this.</p> : null}
      </div>
    </div>
  );
}
