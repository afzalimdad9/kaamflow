"use client";

import { fetchSession, signOutEverywhere } from "@/lib/auth/client";
import type { AuthenticatedUser } from "@/modules/auth/domain/session";

export type AuthStatus = "loading" | "authenticated" | "unauthenticated";

export type AuthSnapshot = {
  status: AuthStatus;
  user: AuthenticatedUser | null;
};

const loadingSnapshot: AuthSnapshot = {
  status: "loading",
  user: null,
};

let snapshot: AuthSnapshot = loadingSnapshot;
let initialization: Promise<void> | null = null;
const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) {
    listener();
  }
}

function update(next: AuthSnapshot) {
  snapshot = next;
  notify();
}

export const authStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);

    return () => {
      listeners.delete(listener);
    };
  },

  getSnapshot() {
    return snapshot;
  },

  getServerSnapshot() {
    return loadingSnapshot;
  },

  initialize() {
    if (!initialization) {
      initialization = authStore.refresh();
    }

    return initialization;
  },

  async refresh() {
    try {
      const user = await fetchSession();
      update({ status: "authenticated", user });
    } catch {
      update({ status: "unauthenticated", user: null });
    }
  },

  async signOut() {
    await signOutEverywhere();
    update({ status: "unauthenticated", user: null });
  },

  reset() {
    initialization = null;
    update(loadingSnapshot);
  },
};
