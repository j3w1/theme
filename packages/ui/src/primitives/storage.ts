/** Minimal key-value storage interface supplied by the host application. */
export interface J3StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

/** Storage object, lazy getter (safe in SSR and restricted frames), or null to disable persistence. */
export type J3StorageInput =
  | J3StorageLike
  | (() => J3StorageLike | null | undefined)
  | null;

function resolveStorage(input: J3StorageInput | undefined): J3StorageLike | null {
  if (!input || typeof window === "undefined") return null;
  try {
    return (typeof input === "function" ? input() : input) ?? null;
  } catch {
    return null;
  }
}

export function readStorage(input: J3StorageInput | undefined, key: string): string | null {
  const store = resolveStorage(input);
  if (!store) return null;
  try {
    return store.getItem(key);
  } catch {
    return null;
  }
}

export function writeStorage(input: J3StorageInput | undefined, key: string, value: string | null): { ok: true } | { ok: false; error: unknown } {
  const store = resolveStorage(input);
  if (!store) return { ok: true };
  try {
    if (value === null) {
      store.removeItem?.(key);
    } else {
      store.setItem(key, value);
    }
    return { ok: true };
  } catch (error) {
    return { ok: false, error };
  }
}
