import { useId, type Ref } from "react";

type CodeInputProps = {
  value: string;
  onChange: (value: string) => void;
  /** A spare code instead of the six numbers from the app. */
  isSpare?: boolean;
  onSpare?: (isSpare: boolean) => void;
  inputRef?: Ref<HTMLInputElement>;
};

/** Where the code from the phone goes. The keyboard of a phone shows numbers, and can offer the code by itself. */
export function CodeInput({ value, onChange, isSpare = false, onSpare, inputRef }: CodeInputProps) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold text-zinc-300">{isSpare ? "Spare code" : "Code from your app"}</label>
      <input
        ref={inputRef}
        id={id}
        key={isSpare ? "spare" : "app"}
        value={value}
        onChange={(event) => onChange(isSpare ? event.target.value : event.target.value.replace(/\D/g, "").slice(0, 6))}
        inputMode={isSpare ? "text" : "numeric"}
        autoComplete={isSpare ? "off" : "one-time-code"}
        autoCapitalize="none"
        spellCheck={false}
        placeholder={isSpare ? "xxxx-xxxx-xxxx" : "123456"}
        aria-describedby={`${id}-hint`}
        className={`h-14 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 font-mono font-semibold text-strong outline-none transition placeholder:font-normal placeholder:text-zinc-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 ${isSpare ? "text-lg" : "text-2xl tracking-[0.3em]"}`}
      />
      <p id={`${id}-hint`} className="mt-1.5 text-sm leading-6 text-zinc-400">{isSpare ? "One of the codes you kept when you switched this on. Each works one time." : "6 numbers. They change every half minute."}</p>
      {onSpare ? <button type="button" onClick={() => onSpare(!isSpare)} className="min-h-11 text-sm font-semibold text-emerald-400 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400">{isSpare ? "Use the code from my app" : "I do not have my phone"}</button> : null}
    </div>
  );
}
