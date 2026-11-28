"use client";

function errorCode(error: unknown) {
  if (typeof error !== "object" || error === null || !("code" in error)) {
    return "";
  }

  return String((error as { code?: unknown }).code ?? "");
}

export function getAuthErrorMessage(error: unknown) {
  const code = errorCode(error);

  if (code.includes("email-not-verified")) {
    return "Verify your email before continuing.";
  }

  if (
    code.includes("invalid-credential") ||
    code.includes("wrong-password") ||
    code.includes("user-not-found")
  ) {
    return "Incorrect email or password.";
  }

  if (code.includes("too-many-requests")) {
    return "Too many attempts. Please try again later.";
  }

  if (code.includes("email-already-in-use")) {
    return "An account already exists for this email.";
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return "Something went wrong. Please try again.";
}
