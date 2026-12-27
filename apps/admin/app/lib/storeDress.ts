"use client";

import { dressCssVariables, type StoreDress } from "@shoppilot/shared";
import type { CSSProperties } from "react";
import { useData } from "./useData";

/** The look and colours as a style, for a box that shows a part of the store. */
export const dressStyle = (dress: StoreDress) => ({ ...dressCssVariables(dress), fontFamily: "var(--font-text)", fontVariantNumeric: "lining-nums" }) as CSSProperties;

/** What the store wears now, so every preview in the admin looks like the store itself. */
export const useStoreDress = () => dressStyle(useData<{ settings?: StoreDress }>("/api/settings").data?.settings ?? {});
