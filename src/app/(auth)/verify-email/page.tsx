"use client";

import {
  inMemoryPersistence,
  sendEmailVerification,
  setPersistence,
  signInWithEmailAndPassword,
} from "firebase/auth";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { AuthCard, FormError } from "@/components/auth/auth-card";
import { useAuth } from "@/components/auth/auth-provider";
import { getAuthErrorMessage } from "@/components/auth/auth-error";
import { FormField } from "@/components/auth/form-field";
import { Button } from "@/components/ui/button";
import { establishSession } from "@/lib/auth/client";
import { getFirebaseAuth } from "@/lib/firebase/client";

export default function VerifyEmailPage() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleResend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    setPending(true);

    try {
      const auth = getFirebaseAuth();
      await setPersistence(auth, inMemoryPersistence);

      let user = auth.currentUser;

      if (!user || user.email !== email) {
        if (!password) {
          throw new Error("Enter your password to request a new link.");
        }

        const credential = await signInWithEmailAndPassword(
          auth,
          email,
          password,
        );
        user = credential.user;
      }

      await user.reload();

      if (user.emailVerified) {
        setMessage("Your email is verified. Continue to your workspace.");
      } else {
        await sendEmailVerification(user);
        setMessage("Verification email sent. Check your inbox.");
      }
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

  return (
    <AuthCard
      title="Verify your email"
      description="Resend a verification link, then continue to your workspace."
      footer={
        <Link
          href="/login"
          className="text-primary underline-offset-4 hover:underline"
        >
          Back to sign in
        </Link>
      }
    >
      <form onSubmit={handleResend} className="space-y-4">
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
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          disabled={pending}
        />

        {message ? (
          <p className="text-sm" role="status">
            {message}
          </p>
        ) : null}

        <FormError message={error} />

        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? "Sending..." : "Resend verification email"}
        </Button>
      </form>

      <Button
        type="button"
        variant="outline"
        className="w-full"
        onClick={() => void handleContinue()}
        disabled={pending}
      >
        I verified my email
      </Button>
    </AuthCard>
  );
}
