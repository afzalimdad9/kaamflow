import "server-only";

import { z } from "zod";

export const auditEventSchema = z.object({
  businessId: z.string().min(1),
  actorUid: z.string().min(1),
  action: z.string().min(1).max(120),
  resourceType: z.string().min(1).max(80),
  resourceId: z.string().min(1).max(200),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export type AuditEventInput = z.infer<typeof auditEventSchema>;
