"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { AuthCard, FormError } from "@/components/auth/auth-card";
import { useAuth } from "@/components/auth/auth-provider";
import { getAuthErrorMessage } from "@/components/auth/auth-error";
import { FormField } from "@/components/auth/form-field";
import { Button } from "@/components/ui/button";
import { establishSession, registerWithEmailPassword } from "@/lib/auth/client";

export default function RegisterPage() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [registered, setRegistered] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);

    try {
      await registerWithEmailPassword(email, password);
      setRegistered(true);
    } catch (error) {
      setError(getAuthErrorMessage(error));
    } finally {
      setPending(false);
    }
  }

  async function handleContinue() {
    setError(null);
    setPending(true);

    try {
      await establishSession();
      await refresh();
      router.replace("/dashboard");
    } catch (error) {
      setError(getAuthErrorMessage(error));
    } finally {
      setPending(false);
    }
  }

  if (registered) {
    return (
      <AuthCard
        title="Check your email"
        description="We sent a verification link to your inbox."
        footer={
          <>
            <span>Already verified?</span>
            <Link
              href="/verify-email"
              className="text-primary ml-1 underline-offset-4 hover:underline"
            >
              Verify email
            </Link>
          </>
        }
      >
        <p className="text-muted-foreground text-sm">
          Open the verification link, then continue below to create your
          workspace.
        </p>

        <FormError message={error} />

        <Button
          type="button"
          className="w-full"
          onClick={() => void handleContinue()}
          disabled={pending}
        >
          {pending ? "Checking..." : "I verified my email"}
        </Button>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Create your account"
      description="Start managing your business in one secure workspace."
      footer={
        <>
          <span>Already have an account?</span>
          <Link
            href="/login"
            className="text-primary ml-1 underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </>
      }
    >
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

        <FormField
          id="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          minLength={6}
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          disabled={pending}
        />

        <FormError message={error} />

        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? "Creating account..." : "Create account"}
        </Button>
      </form>
    </AuthCard>
  );
}
