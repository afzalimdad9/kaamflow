"use client";

import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  inMemoryPersistence,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from "firebase/auth";

import { CSRF_HEADER_NAME } from "@/lib/constants";
import { getFirebaseAuth } from "@/lib/firebase/client";
import type { AuthenticatedUser } from "@/modules/auth/domain/session";

type ApiEnvelope<T> =
  | { success: true; data: T }
  | { success: false; error: { code: string; message: string } };

type SessionCreationData = {
  user: AuthenticatedUser;
  csrfToken: string;
};

let csrfToken: string | null = null;
let persistenceReady: Promise<void> | null = null;

function ensureMemoryPersistence() {
  if (!persistenceReady) {
    persistenceReady = setPersistence(getFirebaseAuth(), inMemoryPersistence);
  }

  return persistenceReady;
}

async function apiRequest<T>(path: string, init?: RequestInit) {
  const response = await fetch(path, {
    credentials: "include",
    cache: "no-store",
    ...init,
  });
  const payload = (await response.json()) as ApiEnvelope<T>;

  if (!response.ok || !payload.success) {
    throw new Error(
      payload.success ? "Request failed." : payload.error.message,
    );
  }

  return payload.data;
}

export async function getCsrfToken() {
  if (csrfToken) {
    return csrfToken;
  }

  const data = await apiRequest<{ csrfToken: string }>("/api/v1/auth/csrf");
  csrfToken = data.csrfToken;

  return csrfToken;
}

export function fetchSession() {
  return apiRequest<AuthenticatedUser>("/api/v1/auth/session");
}

export async function establishSession() {
  await ensureMemoryPersistence();

  const user = getFirebaseAuth().currentUser;

  if (!user) {
    throw new Error("No authenticated Firebase user is available.");
  }

  const idToken = await user.getIdToken();
  const token = await getCsrfToken();
  const data = await apiRequest<SessionCreationData>("/api/v1/auth/session", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      [CSRF_HEADER_NAME]: token,
    },
    body: JSON.stringify({ idToken }),
  });

  csrfToken = data.csrfToken;

  return data.user;
}

export async function signInWithEmailPassword(email: string, password: string) {
  await ensureMemoryPersistence();

  await signInWithEmailAndPassword(getFirebaseAuth(), email, password);

  try {
    return await establishSession();
  } catch (error) {
    await signOut(getFirebaseAuth());
    throw error;
  }
}

export async function registerWithEmailPassword(
  email: string,
  password: string,
) {
  await ensureMemoryPersistence();

  const credential = await createUserWithEmailAndPassword(
    getFirebaseAuth(),
    email,
    password,
  );

  try {
    await sendEmailVerification(credential.user);
  } finally {
    await signOut(getFirebaseAuth());
  }

  return credential.user.uid;
}

export async function signInWithGoogle() {
  await ensureMemoryPersistence();

  await signInWithPopup(getFirebaseAuth(), new GoogleAuthProvider());

  try {
    return await establishSession();
  } catch (error) {
    await signOut(getFirebaseAuth());
    throw error;
  }
}

export async function sendPasswordReset(email: string) {
  await ensureMemoryPersistence();
  await sendPasswordResetEmail(getFirebaseAuth(), email);
}

export async function signOutEverywhere() {
  const token = await getCsrfToken().catch(() => null);

  if (token) {
    try {
      await apiRequest<{ revoked: boolean }>("/api/v1/auth/session", {
        method: "DELETE",
        headers: { [CSRF_HEADER_NAME]: token },
      });
    } catch {
      // Local cleanup still proceeds when the server session is already gone.
    }
  }

  csrfToken = null;
  await signOut(getFirebaseAuth());
}
