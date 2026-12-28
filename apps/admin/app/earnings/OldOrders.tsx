import { useEffect, useRef, useState } from "react";
import { useAdminToast } from "../components/AdminToast";
import { RowButton } from "../components/simpleForm";
import { getApiErrorMessage } from "../lib/api";

/**
 * Shown after a number was changed. Orders keep the costs of their day, and that is right for a new price.
 * Only the owner knows whether it was one, or a mistake.
 */
export function OldOrders({ onCorrect, onClose }: { onCorrect: () => Promise<unknown>; onClose: () => void }) {
  const toast = useAdminToast();
  const [isBusy, setIsBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  // Whoever saved far down the list would never see the question.
  useEffect(() => box.current?.scrollIntoView({ block: "center", behavior: "smooth" }), []);

  const correct = async () => {
    setIsBusy(true);
    try {
      await onCorrect();
      toast.success("The orders before have the new number too.");
      onClose();
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "This could not be changed. Please try again."));
      setIsBusy(false);
    }
  };

  return (
    <div ref={box} role="status" className="rounded-2xl border border-sky-900/60 bg-sky-950/40 p-4">
      <p className="text-sm leading-6 text-sky-200">New orders count with the new number. The orders before keep the old one, because that is what you paid then. Was the old number a mistake?</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <RowButton disabled={isBusy} onClick={() => void correct()}>{isBusy ? "Changing…" : "Yes, change the old orders too"}</RowButton>
        <RowButton disabled={isBusy} onClick={onClose}>No, it is a new price</RowButton>
      </div>
    </div>
  );
}
