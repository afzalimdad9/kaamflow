import { z } from "zod";

import { AppError } from "@/lib/errors/app-error";

export const sessionCreateSchema = z.object({
  idToken: z.string().trim().min(10).max(4096),
});

export type SessionCreateInput = z.infer<typeof sessionCreateSchema>;

export function parseSessionCreate(body: unknown): SessionCreateInput {
  const result = sessionCreateSchema.safeParse(body);

  if (!result.success) {
    const field = result.error.issues[0]?.path.join(".") || "body";
    throw new AppError(
      "INVALID_REQUEST",
      400,
      `Invalid request field: ${field}`,
    );
  }

  return result.data;
}
