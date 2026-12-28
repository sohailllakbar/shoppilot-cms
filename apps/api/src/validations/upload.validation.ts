import { isIP } from "node:net";
import { z } from "zod";

/**
 * A photo that is on the internet for everybody. The photo service fetches it, not we. It would also take a
 * file on our own disk ("/etc/passwd") or a store of files ("s3:"), so only real web addresses get through.
 */
const isPublicLink = (value: string) => {
  if (!URL.canParse(value)) return false;
  const { protocol, hostname, username, password } = new URL(value);
  return /^https?:$/.test(protocol) && !username && !password && hostname.includes(".") && !isIP(hostname) && !hostname.startsWith("[") && !/\.(localhost|local|internal|lan|home\.arpa)\.?$/i.test(hostname);
};

export const copyImageSchema = z.object({
  body: z.object({ url: z.string({ required_error: "Please send the link of the photo" }).trim().max(2000, "This link is too long").refine(isPublicLink, "This is not the link of a photo") })
});

export type CopyImageInput = z.infer<typeof copyImageSchema>["body"];
