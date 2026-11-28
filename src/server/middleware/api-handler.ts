import "server-only";

import type { NextRequest, NextResponse } from "next/server";

import { jsonFailure } from "@/lib/api/response";
import { hasValidOrigin, readCsrfHeader } from "@/lib/security/cookies";
import { AppError } from "@/lib/errors/app-error";
import { withRateLimit } from "@/server/middleware/rate-limit";

type ApiHandler = (request: NextRequest) => Promise<NextResponse>;

type ApiHandlerOptions = {
  csrf?: boolean;
  rateLimit?: { limit: number; windowMs: number };
};

function isPrerenderSignal(error: unknown) {
  if (typeof error !== "object" || error === null || !("digest" in error)) {
    return false;
  }

  const digest = (error as { digest?: unknown }).digest;

  return (
    digest === "HANGING_PROMISE_REJECTION" ||
    digest === "NEXT_PRERENDER_INTERRUPTED"
  );
}

export function withApiHandler(
  handler: ApiHandler,
  options: ApiHandlerOptions = {},
) {
  return async (request: NextRequest) => {
    const run = async () => {
      if (options.csrf) {
        if (!hasValidOrigin(request)) {
          throw new AppError(
            "INVALID_ORIGIN",
            403,
            "Request origin is not allowed.",
          );
        }

        if (!readCsrfHeader(request)) {
          throw new AppError(
            "CSRF_FAILED",
            403,
            "CSRF token is missing or invalid.",
          );
        }
      }

      return await handler(request);
    };

    try {
      return options.rateLimit
        ? await withRateLimit(request, options.rateLimit, run)
        : await run();
    } catch (error) {
      if (isPrerenderSignal(error)) {
        throw error;
      }

      return jsonFailure(error);
    }
  };
}
