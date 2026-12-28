import { isRtl, wordParts } from "@shoppilot/shared";
import { Fragment, type ReactNode } from "react";

/** A sentence with something inside that is not plain text: <Say text="{code} is applied." parts={{ code: <strong>…</strong> }} /> */
export function Say({ text, parts }: { text: string; parts: Record<string, ReactNode> }) {
  // An English name or a price keeps its own direction inside a sentence from right to left.
  return wordParts(text).map((part, index) => <Fragment key={index}>{"text" in part ? part.text : isRtl() ? <bdi>{parts[part.name]}</bdi> : parts[part.name]}</Fragment>);
}
