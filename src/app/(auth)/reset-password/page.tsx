"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

import { AuthCard, FormError } from "@/components/auth/auth-card";
import { getAuthErrorMessage } from "@/components/auth/auth-error";
import { FormField } from "@/components/auth/form-field";
import { Button } from "@/components/ui/button";
import { sendPasswordReset } from "@/lib/auth/client";

export default function ResetPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);

    try {
      await sendPasswordReset(email);
      setSent(true);
    } catch (error) {
      setError(getAuthErrorMessage(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthCard
      title="Reset your password"
      description="We will email you a link to choose a new password."
      footer={
        <Link
          href="/login"
          className="text-primary underline-offset-4 hover:underline"
        >
          Back to sign in
        </Link>
      }
    >
      {sent ? (
        <p className="text-sm" role="status">
          Password reset email sent. Check your inbox.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField
            id="email"
            label="Email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={pending}
          />

          <FormError message={error} />

          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Sending..." : "Send reset link"}
          </Button>
        </form>
      )}
    </AuthCard>
  );
}
