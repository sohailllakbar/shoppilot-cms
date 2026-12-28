import { useEffect, useRef, useState } from "react";

/** A small window below a button. A click beside it, or Escape, closes it. */
export function usePopover() {
  const ref = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const clickedBeside = (event: PointerEvent) => !ref.current?.contains(event.target as Node) && setIsOpen(false);
    const pressedEscape = (event: KeyboardEvent) => event.key === "Escape" && setIsOpen(false);
    document.addEventListener("pointerdown", clickedBeside);
    document.addEventListener("keydown", pressedEscape);
    return () => {
      document.removeEventListener("pointerdown", clickedBeside);
      document.removeEventListener("keydown", pressedEscape);
    };
  }, [isOpen]);

  return { ref, isOpen, setIsOpen };
}
