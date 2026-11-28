"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { AuthCard, FormError } from "@/components/auth/auth-card";
import { useAuth } from "@/components/auth/auth-provider";
import { getAuthErrorMessage } from "@/components/auth/auth-error";
import { FormField } from "@/components/auth/form-field";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { signInWithEmailPassword, signInWithGoogle } from "@/lib/auth/client";

export default function LoginPage() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);

    try {
      await signInWithEmailPassword(email, password);
      await refresh();
      router.replace("/dashboard");
    } catch (error) {
      setError(getAuthErrorMessage(error));
    } finally {
      setPending(false);
    }
  }

  async function handleGoogleSignIn() {
    setError(null);
    setPending(true);

    try {
      await signInWithGoogle();
      await refresh();
      router.replace("/dashboard");
    } catch (error) {
      setError(getAuthErrorMessage(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthCard
      title="Welcome back"
      description="Sign in to continue to your workspace."
      footer={
        <>
          <span>New to KaamFlow?</span>
          <Link
            href="/register"
            className="text-primary ml-1 underline-offset-4 hover:underline"
          >
            Create an account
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
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          disabled={pending}
        />

        <FormError message={error} />

        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? "Signing in..." : "Sign in"}
        </Button>
      </form>

      <div className="relative py-1">
        <Separator />
        <span className="bg-card text-muted-foreground absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 px-2 text-xs">
          or
        </span>
      </div>

      <Button
        type="button"
        variant="outline"
        className="w-full"
        onClick={() => void handleGoogleSignIn()}
        disabled={pending}
      >
        Continue with Google
      </Button>

      <div className="flex justify-center gap-4 text-sm">
        <Link
          href="/reset-password"
          className="text-primary underline-offset-4 hover:underline"
        >
          Forgot password?
        </Link>
        <Link
          href="/verify-email"
          className="text-primary underline-offset-4 hover:underline"
        >
          Verify email
        </Link>
      </div>
    </AuthCard>
  );
}
