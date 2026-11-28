import { NextResponse } from "next/server";

import { isAppError, toAppError } from "@/lib/errors/app-error";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, private",
};

export function jsonSuccess<T>(data: T, status = 200) {
  return NextResponse.json(
    { success: true, data },
    { status, headers: NO_STORE_HEADERS },
  );
}

export function jsonFailure(error: unknown) {
  const appError = toAppError(error);

  if (!isAppError(error)) {
    console.error("[KaamFlow] Unhandled API error", error);
  }

  return NextResponse.json(
    {
      success: false,
      error: {
        code: appError.code,
        message: appError.message,
      },
    },
    { status: appError.status, headers: NO_STORE_HEADERS },
  );
}
