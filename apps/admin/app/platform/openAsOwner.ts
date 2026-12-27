import { ask } from "../components/AskWindow";
import { apiFetch } from "../lib/api";
import { beginImpersonation } from "../lib/auth";
import type { ImpersonateResponse } from "./types";

type Person = { _id?: string; name: string; email: string };

/** Opens a store as the person who runs it, after a question. True when the admin of that store is open now. */
export const openAsOwner = async (store: { _id: string; name: string }, person: Person) => {
  if (!(await ask({ title: `Open "${store.name}" as its admin?`, text: `You are signed in as ${person.email} for up to 30 minutes. This is written in the log.`, yes: "Open store" }))) return false;

  const { data } = await apiFetch<ImpersonateResponse>(`/api/stores/${store._id}/impersonate`, { method: "POST", body: JSON.stringify(person._id ? { adminId: person._id } : {}) });
  if (!data) return false;
  beginImpersonation(data.token, { id: data.admin.id, name: person.name, email: data.admin.email, role: data.admin.role, isActive: true });
  return true;
};
