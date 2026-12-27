import type { PersonalText } from "@shoppilot/shared";
import { TextField } from "./TextField";

/** What the buyer writes on the product, with the letters counted while typing. */
export function PersonalTextField({ offer, value, onChange, problem }: { offer: PersonalText; value: string; onChange: (value: string) => void; problem: string }) {
  const used = [...value].length;
  const count = used ? `${used} of ${offer.maxLength} letters` : `Up to ${offer.maxLength} letters`;
  return (
    <TextField
      label={offer.isRequired ? offer.label : `${offer.label} (optional)`}
      value={value}
      onChange={onChange}
      maxLength={offer.maxLength}
      hint={[offer.hint?.trim(), count].filter(Boolean).join(" · ")}
      problem={problem}
    />
  );
}
