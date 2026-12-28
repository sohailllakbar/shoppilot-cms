import { useState } from "react";
import { useAdminToast } from "../components/AdminToast";
import { apiFetch, getApiErrorMessage } from "./api";

type Row = { _id: string; sortOrder: number };

/**
 * A list that the owner puts in order and changes with one tap. The change shows at once, and when saving
 * fails, the list goes back to what the store has. `path` is the address of the list, without its search.
 */
export function useOrderedList<Item extends Row>(path: string, items: Item[], show: (next: Item[]) => void, reload: () => Promise<unknown>) {
  const toast = useAdminToast();
  const [isBusy, setIsBusy] = useState(false);

  const save = async (next: Item[], changes: Array<[id: string, change: Partial<Item>]>) => {
    setIsBusy(true);
    show(next);
    try {
      await Promise.all(changes.map(([id, change]) => apiFetch(`${path}/${id}`, { method: "PATCH", body: JSON.stringify(change) })));
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "This could not be saved. Please try again."));
    } finally {
      await reload().catch(() => undefined);
      setIsBusy(false);
    }
  };

  const move = (from: number, to: number) => {
    const next = [...items];
    next.splice(to, 0, ...next.splice(from, 1));
    const changes = next.flatMap((item, sortOrder): Array<[string, Partial<Item>]> => (item.sortOrder === sortOrder ? [] : [[item._id, { sortOrder } as Partial<Item>]]));
    void save(next.map((item, sortOrder) => ({ ...item, sortOrder })), changes);
  };

  const change = (item: Item, patch: Partial<Item>) => void save(items.map((each) => (each._id === item._id ? { ...each, ...patch } : each)), [[item._id, patch]]);

  return { isBusy, move, change };
}
