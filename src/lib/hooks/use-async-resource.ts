"use client";

import { useEffect, useSyncExternalStore } from "react";

export type AsyncResourceState<T> = {
  data: T | null;
  error: string | null;
  loading: boolean;
};

export type AsyncResource<T> = {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => AsyncResourceState<T>;
  getServerSnapshot: () => AsyncResourceState<T>;
  refresh: () => Promise<void>;
};

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export function createAsyncResource<T>(
  fetcher: () => Promise<T>,
): AsyncResource<T> {
  const listeners = new Set<() => void>();
  const serverSnapshot: AsyncResourceState<T> = {
    data: null,
    error: null,
    loading: true,
  };

  let state: AsyncResourceState<T> = serverSnapshot;

  function update(next: AsyncResourceState<T>) {
    state = next;

    for (const listener of listeners) {
      listener();
    }
  }

  return {
    subscribe(listener) {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },

    getSnapshot() {
      return state;
    },

    getServerSnapshot() {
      return serverSnapshot;
    },

    async refresh() {
      update({ data: state.data, error: null, loading: true });

      try {
        const data = await fetcher();
        update({ data, error: null, loading: false });
      } catch (error) {
        update({
          data: state.data,
          error: errorMessage(error, "Could not load data."),
          loading: false,
        });
      }
    },
  };
}

export function useAsyncResource<T>(resource: AsyncResource<T>) {
  const state = useSyncExternalStore(
    resource.subscribe,
    resource.getSnapshot,
    resource.getServerSnapshot,
  );

  useEffect(() => {
    void resource.refresh();
  }, [resource]);

  return { ...state, refresh: resource.refresh };
}
