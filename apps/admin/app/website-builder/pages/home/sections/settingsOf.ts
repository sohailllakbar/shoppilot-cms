import { hrefForLink, type HeroLink, say } from "@shoppilot/shared";

/** A saved choice, or the first one when nothing useful is saved. */
export const choiceOf = <Value extends string>(saved: unknown, choices: ReadonlyArray<readonly [Value, string]>, fallback: Value = choices[0]![0]): Value => choices.find(([value]) => value === String(saved))?.[0] ?? fallback;

export const wordsOf = (saved: unknown) => (typeof saved === "string" ? saved : "");

/** The same choices for the select of a form. */
export const optionsOf = (choices: ReadonlyArray<readonly [string, string]>) => choices.map(([value, label]): [string, string] => [value, say(label)]);

/** A button needs its words and a place to go, or neither. */
export const buttonProblem = (words: string, link: HeroLink) => (words.trim() && !hrefForLink(link) ? "Please choose where the button goes, or leave out its words." : "");

export const titlePlaces = [["center", "In the middle"], ["left", "On the left"]] as const;
export type TitlePlace = (typeof titlePlaces)[number][0];
