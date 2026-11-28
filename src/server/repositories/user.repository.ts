import "server-only";

import { FieldValue } from "firebase-admin/firestore";

import { getAdminFirestore } from "@/lib/firebase/admin";
import type { AuthenticatedUser } from "@/modules/auth/domain/session";

type UserIdentity = {
  uid: string;
  email?: string;
  emailVerified?: boolean;
  displayName?: string;
  photoURL?: string;
};

function userDocument(uid: string) {
  return getAdminFirestore().collection("users").doc(uid);
}

export async function upsertUserFromIdentity(identity: UserIdentity) {
  const reference = userDocument(identity.uid);
  const snapshot = await reference.get();
  const isNewUser = !snapshot.exists;
  const now = FieldValue.serverTimestamp();

  const data: Record<string, unknown> = {
    uid: identity.uid,
    email: identity.email ?? null,
    emailVerified: identity.emailVerified ?? false,
    lastSignInAt: now,
    updatedAt: now,
  };

  if (identity.displayName) {
    data.displayName = identity.displayName;
  }

  if (identity.photoURL) {
    data.photoURL = identity.photoURL;
  }

  if (isNewUser) {
    data.displayName = identity.displayName ?? null;
    data.photoURL = identity.photoURL ?? null;
    data.status = "active";
    data.createdAt = now;
  }

  await reference.set(data, { merge: true });
}

export async function getActiveUser(
  uid: string,
): Promise<AuthenticatedUser | null> {
  const snapshot = await userDocument(uid).get();

  if (!snapshot.exists || snapshot.get("status") !== "active") {
    return null;
  }

  return {
    uid,
    email: snapshot.get("email") ?? null,
    emailVerified: Boolean(snapshot.get("emailVerified")),
    displayName: snapshot.get("displayName") ?? null,
    status: "active",
  };
}

export async function markUserRevoked(uid: string) {
  await userDocument(uid).set(
    {
      lastLogoutAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true },
  );
}
