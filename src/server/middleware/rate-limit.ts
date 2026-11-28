import "server-only";

import type { NextRequest } from "next/server";

import { AppError } from "@/lib/errors/app-error";

type RateLimitRule = {
  limit: number;
  windowMs: number;
};

type RateLimitBucket = {
  count: number;
  resetAt: number;
};

const buckets = new Map<string, RateLimitBucket>();

function rateLimitKey(request: NextRequest) {
  const forwarded = request.headers.get("x-forwarded-for");

  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }

  return request.headers.get("x-real-ip") || "local";
}

function enforceRateLimit(request: NextRequest, rule: RateLimitRule) {
  const key = `${rateLimitKey(request)}:${rule.windowMs}:${rule.limit}`;
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || now >= bucket.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + rule.windowMs });
    return;
  }

  if (bucket.count >= rule.limit) {
    throw new AppError(
      "RATE_LIMITED",
      429,
      "Too many requests. Please try again later.",
    );
  }

  bucket.count += 1;
}

export function withRateLimit<T>(
  request: NextRequest,
  rule: RateLimitRule | undefined,
  handler: () => Promise<T>,
) {
  if (rule) {
    enforceRateLimit(request, rule);
  }

  return handler();
}
