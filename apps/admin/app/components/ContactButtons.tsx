import { whatsappLink } from "@shoppilot/shared";
import { greeting } from "../customers/customerText";
import { sayIn, writingTo, type Say } from "../lib/shopperWords";
import { useStoreSettings } from "../lib/useMoney";

const button = "inline-flex min-h-12 items-center justify-center rounded-xl border px-5 text-sm font-semibold transition";
const plain = `${button} border-zinc-700 text-zinc-200 hover:border-zinc-500 hover:bg-zinc-900`;

type ContactButtonsProps = {
  name: string;
  phone: string;
  email: string;
  /** What it is about: the start of the WhatsApp message, after the greeting. */
  about?: (say: Say) => string;
  /** The subject of the email. */
  subject: string;
  verb?: "Write" | "Answer";
};

/** The three ways to reach a customer. Each opens the owner's own app with the first words already there; nothing is sent by itself. */
export function ContactButtons({ name, phone, email, about, subject, verb = "Write" }: ContactButtonsProps) {
  const store = useStoreSettings();
  const { language } = writingTo(store);
  const hello = greeting(name, store?.storeName, language);
  const whatsapp = store ? whatsappLink(phone, { currency: store.currency, text: about ? `${hello}${about(sayIn(language))} ` : hello }) : "";
  const number = phone.replace(/[^\d+]/g, "");
  return (
    <div className="grid gap-2 sm:flex sm:flex-wrap">
      {whatsapp ? <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={`${button} border-emerald-500/60 text-emerald-300 hover:bg-emerald-500/10`}>{verb} on WhatsApp</a> : null}
      {email ? <a href={`mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(`${hello.trim()}\n\n`)}`} className={plain}>{verb} by email</a> : null}
      {number ? <a href={`tel:${number}`} className={plain}>Call {phone}</a> : null}
    </div>
  );
}
