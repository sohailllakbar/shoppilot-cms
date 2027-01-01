import { say } from "@shoppilot/shared";
import { Monitor, Moon, Sun } from "lucide-react";
import { useState } from "react";
import { readTheme, saveTheme, type AdminTheme } from "../../lib/adminTheme";

const choices = [
  { id: "dark", label: "Dark", icon: Moon },
  { id: "light", label: "Light", icon: Sun },
  { id: "device", label: "Auto", icon: Monitor }
] as const;

/** Dark, light, or the same as the phone or computer. It is remembered on this device only. */
export function ThemeSwitch() {
  const [theme, setTheme] = useState<AdminTheme>(readTheme);
  return (
    <div role="radiogroup" aria-label={say("Colours of the admin")} className="grid grid-cols-3 gap-1 rounded-xl border border-zinc-800 p-1">
      {choices.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={theme === id}
          title={id === "device" ? "The same as your phone or computer" : undefined}
          onClick={() => {
            setTheme(id);
            saveTheme(id);
          }}
          className={`flex min-h-11 items-center justify-center gap-2 rounded-lg text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${theme === id ? "bg-zinc-800 text-strong" : "text-zinc-400 hover:text-strong"}`}
        >
          <Icon aria-hidden="true" className="h-4 w-4" /> {label}
        </button>
      ))}
    </div>
  );
}
