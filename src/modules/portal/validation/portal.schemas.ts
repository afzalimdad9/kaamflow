import { z } from "zod";

import { AppError } from "@/lib/errors/app-error";

export const portalLinkRequestSchema = z.object({
  businessId: z.string().min(1).max(200),
  customerId: z.string().min(1).max(200),
});

export const portalLinkSchema = portalLinkRequestSchema;

export type PortalLinkInput = z.infer<typeof portalLinkRequestSchema>;

export function parsePortalLinkRequest(body: unknown): PortalLinkInput {
  const result = portalLinkRequestSchema.safeParse(body);

  if (!result.success) {
    throw new AppError(
      "INVALID_REQUEST",
      400,
      "Business and customer identifiers are invalid.",
    );
  }

  return result.data;
}
