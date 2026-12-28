import type { ReactNode } from "react";
import { isRtl } from "../../words";
import type { HeroButtonIcon } from "../types";

const iconPaths: Record<Exclude<HeroButtonIcon, "none">, ReactNode> = {
  arrow_right: <path d="M5 12h14m-6-6 6 6-6 6" />,
  arrow_up_right: <path d="M7 17 17 7M8 7h9v9" />,
  bag: (
    <>
      <path d="M6 7h12l1 13H5L6 7Z" />
      <path d="M9 7a3 3 0 0 1 6 0" />
    </>
  ),
  cart: (
    <>
      <circle cx="9" cy="20" r="1.4" />
      <circle cx="18" cy="20" r="1.4" />
      <path d="M3 4h2.5l2.2 11h10.6L20 8H6.2" />
    </>
  ),
  heart: <path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.500-7 10-7 10Z" />,
  play: <path d="M8 5v14l11-7-11-7Z" />,
  sparkle: <path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2 2-6Z" />
};

export function HeroIcon({ name }: { name: HeroButtonIcon }) {
  if (name === "none") return null;
  return (
    <svg style={isRtl() && name.startsWith("arrow") ? { transform: "scaleX(-1)" } : undefined} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {iconPaths[name]}
    </svg>
  );
}
