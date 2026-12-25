import { HeroCountdown as SharedCountdown } from "../heroCore/HeroCountdown";
import type { TextOverImageConfig } from "./types";

/** Text Over Image's countdown: the shared one, in this layout's class prefix. */
export function HeroCountdown({ countdown }: { countdown: TextOverImageConfig["promo"]["countdown"] }) {
  return <SharedCountdown countdown={countdown} prefix="toi" />;
}
