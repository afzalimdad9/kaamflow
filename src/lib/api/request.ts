import "server-only";

import { AppError } from "@/lib/errors/app-error";

export async function readJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new AppError(
      "INVALID_REQUEST",
      400,
      "Request body must be valid JSON.",
    );
  }
}
