import { z } from "zod";
import { staffTiers } from "../models/user.model.js";
import { objectIdSchema } from "../validators/common.validation.js";

const params = z.object({ id: objectIdSchema });
const staffTier = z.enum(staffTiers, { errorMap: () => ({ message: "Choose what this person may do" }) });

export const teamMemberIdSchema = z.object({ params });

export const addTeamMemberSchema = z.object({
  body: z
    .object({
      name: z.string({ required_error: "Write a name" }).trim().min(2, "Write a name with at least 2 letters").max(100, "This name is too long"),
      email: z.string({ required_error: "Write an email" }).trim().toLowerCase().max(254, "This email is too long").email("This does not look like an email"),
      staffTier
    })
    .strict()
});

export const updateTeamMemberSchema = z.object({
  params,
  body: z
    .object({ staffTier, isActive: z.boolean() })
    .partial()
    .strict()
    .refine((body) => Object.keys(body).length > 0, "Nothing to change")
});

export type AddTeamMemberInput = z.infer<typeof addTeamMemberSchema>["body"];
export type UpdateTeamMemberInput = z.infer<typeof updateTeamMemberSchema>["body"];
