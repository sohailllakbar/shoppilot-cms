import type { HeroLink } from "@shoppilot/shared";
import { Input } from "../../../../components/simpleForm";
import { LinkPicker } from "../../../hero-kit/LinkPicker";

/** The words of a button, and where it goes. The place is asked only when there are words. */
export function ButtonFields({ label = "Words on the button", hint = "Leave it empty for no button.", placeholder, words, link, onChange }: { label?: string; hint?: string; placeholder?: string; words: string; link: HeroLink; onChange: (next: { words?: string; link?: HeroLink }) => void }) {
  return (
    <div className="space-y-5">
      <Input label={label} hint={hint} placeholder={placeholder} value={words} onChange={(next) => onChange({ words: next.slice(0, 40) })} />
      {words.trim() ? (
        <div>
          <p className="mb-2 text-sm font-semibold text-zinc-300">Where it goes</p>
          <LinkPicker link={link} onChange={(next) => onChange({ link: next })} />
        </div>
      ) : null}
    </div>
  );
}
