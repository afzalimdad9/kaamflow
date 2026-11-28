import "server-only";

import { AppError } from "@/lib/errors/app-error";

export type Pagination = {
  limit: number;
  offset: number;
};

export function parsePagination(params: URLSearchParams): Pagination {
  const rawLimit = Number(params.get("limit") ?? "25");
  const rawOffset = Number(params.get("offset") ?? "0");

  if (!Number.isInteger(rawLimit) || !Number.isInteger(rawOffset)) {
    throw new AppError(
      "INVALID_REQUEST",
      400,
      "Pagination values must be integers.",
    );
  }

  return {
    limit: Math.min(Math.max(rawLimit, 1), 100),
    offset: Math.min(Math.max(rawOffset, 0), 1000),
  };
}
