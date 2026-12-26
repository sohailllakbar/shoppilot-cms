import type { AuthUser } from "./auth";

export type Level = NonNullable<AuthUser["staffTier"]>;

/** What each person may do. The API decides; these are the words for it. */
export const levels: Array<{ id: Level; name: string; text: string }> = [
  { id: "manager", name: "Manager", text: "Runs the shop with you: orders, products, sales, the website and the settings. Cannot change your team." },
  { id: "staff", name: "Staff", text: "Sees orders and moves them on, answers messages. Cannot change products, prices or the website." },
  { id: "viewer", name: "Can only look", text: "Sees almost everything, but changes nothing." },
  { id: "owner", name: "Owner", text: "Everything, also your team. Only for somebody you trust like yourself." }
];

export const levelName = (level: Level | null | undefined) => levels.find((item) => item.id === (level ?? "owner"))?.name ?? "";
