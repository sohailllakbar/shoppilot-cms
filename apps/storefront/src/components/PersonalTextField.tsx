import { t } from "@shoppilot/shared";
import type { PersonalText } from "@shoppilot/shared";
import { TextField } from "./TextField";

/** What the buyer writes on the product, with the letters counted while typing. */
export function PersonalTextField({ offer, value, onChange, problem }: { offer: PersonalText; value: string; onChange: (value: string) => void; problem: string }) {
  const used = [...value].length;
  const label = t(offer.label);
  const count = used ? t("{used} of {maxLength} letters", { used, maxLength: offer.maxLength }) : t("Up to {maxLength} letters", { maxLength: offer.maxLength });
  return (
    <TextField
      label={offer.isRequired ? label : t("{label} (optional)", { label })}
      value={value}
      onChange={onChange}
      maxLength={offer.maxLength}
      hint={[offer.hint?.trim() && t(offer.hint.trim()), count].filter(Boolean).join(" · ")}
      problem={problem}
    />
  );
}
