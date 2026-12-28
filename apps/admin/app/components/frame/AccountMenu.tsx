import { KeyRound, LogOut } from "lucide-react";
import Link from "next/link";
import { logout, type AuthUser } from "../../lib/auth";
import { levelName } from "../../lib/levels";
import { usePopover } from "../../lib/usePopover";
import { silenceThisDevice } from "../../lib/phoneNews";
import { ThemeSwitch } from "./ThemeSwitch";

const row = "flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold text-zinc-200 transition hover:bg-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400";

/** Who is signed in, with their password, the colours of the admin and the way out. */
export function AccountMenu({ user }: { user: AuthUser | null }) {
  const { ref, isOpen, setIsOpen } = usePopover();
  const name = user?.name || "Admin";
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-expanded={isOpen} aria-label={`${name}: your account`} onClick={() => setIsOpen(!isOpen)} className="grid h-11 w-11 place-items-center rounded-full bg-emerald-500 text-base font-bold uppercase text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-bar">
        {name.slice(0, 1)}
      </button>
      {isOpen ? (
        <div className="absolute right-0 top-full z-50 mt-3 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-zinc-800 bg-zinc-950 p-2 shadow-xl shadow-black/20">
          <div className="px-3 pb-3 pt-2">
            <p className="break-words font-semibold text-strong">{name}</p>
            <p className="break-words text-sm leading-6 text-zinc-400">{user?.email}</p>
            <p className="text-sm leading-6 text-zinc-400">{user?.role === "platform_admin" ? "Platform" : levelName(user?.staffTier)}</p>
          </div>
          <ThemeSwitch />
          <div className="mt-2 border-t border-zinc-800 pt-2">
            <Link href="/my-password" onClick={() => setIsOpen(false)} className={row}><KeyRound aria-hidden="true" className="h-5 w-5 text-zinc-500" /> Change my password</Link>
            <button type="button" onClick={() => void silenceThisDevice().finally(logout)} className={row}><LogOut aria-hidden="true" className="h-5 w-5 text-zinc-500" /> Sign out</button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
