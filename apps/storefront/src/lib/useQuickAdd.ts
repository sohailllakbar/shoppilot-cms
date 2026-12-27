import { useEffect, useRef, useState } from "react";
import { openQuickAdd } from "../components/quickAddEvents";
import { addToBag } from "./bag";
import { notifyCartAdded, notifyCartUpdated } from "./bagEvents";
import { needsOptionChoice } from "./productOptions";
import type { Product } from "./storefront";

type State = "idle" | "saving" | "added" | "error";

/** Puts one piece in the bag. When there is a size or a text to choose, the picker opens instead. */
export const useQuickAdd = (product: Product) => {
  const [state, setState] = useState<State>("idle");
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const add = async () => {
    if (needsOptionChoice(product)) return openQuickAdd(product);
    window.clearTimeout(timer.current);
    setState("saving");
    try {
      await addToBag({ product: product._id, quantity: 1 }, { name: product.name, price: product.discountPrice ?? product.price });
      setState("added");
      notifyCartUpdated();
      notifyCartAdded();
    } catch {
      setState("error");
    }
    timer.current = window.setTimeout(() => setState("idle"), 1800);
  };

  return { state, add };
};
