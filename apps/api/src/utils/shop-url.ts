import { env } from "../config/env.js";

type Shop = { slug: string; ownAddress?: { name: string; liveSince?: Date | null } | null };

/** Every shop has an address of ours, such as https://noor.example.com. */
export const oldUrlOf = (slug: string) => env.storefrontUrl.replace("{slug}", slug).replace(/\/+$/, "");

/** Where shoppers find a shop, for emails and links. Only from what is written down here, never from a request. */
export const shopUrlOf = ({ slug, ownAddress }: Shop) => (ownAddress?.liveSince ? `https://${ownAddress.name}` : oldUrlOf(slug));
