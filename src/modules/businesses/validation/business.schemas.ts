import { z } from "zod";

import { AppError } from "@/lib/errors/app-error";
import { INDUSTRIES } from "@/modules/businesses/types";

export const createBusinessSchema = z.object({
  name: z.string().trim().min(2).max(100),
  industry: z.enum(INDUSTRIES),
});

export const addMemberSchema = z.object({
  email: z.email().max(254),
  role: z.enum(["manager", "employee"]),
});

export type CreateBusinessInput = z.infer<typeof createBusinessSchema>;
export type AddMemberInput = z.infer<typeof addMemberSchema>;

export function parseCreateBusiness(body: unknown): CreateBusinessInput {
  const result = createBusinessSchema.safeParse(body);

  if (!result.success) {
    throw new AppError(
      "INVALID_REQUEST",
      400,
      "Business name or industry is invalid.",
    );
  }

  return result.data;
}

export function parseAddMember(body: unknown): AddMemberInput {
  const result = addMemberSchema.safeParse(body);

  if (!result.success) {
    throw new AppError(
      "INVALID_REQUEST",
      400,
      "Member email or role is invalid.",
    );
  }

  return result.data;
}
