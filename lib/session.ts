const KEY = "qkey.session.v1";
const ENCRYPTION = "qkey.encryption.v1";

export function readSessionRaw(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function writeSessionRaw(value: string): void {
  window.sessionStorage.setItem(KEY, value);
}

export function clearSession(): void {
  try {
    window.sessionStorage.removeItem(KEY);
    window.sessionStorage.removeItem(ENCRYPTION);
  } catch {
    /* ignore */
  }
}

export function readEncryptionId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage.getItem(ENCRYPTION);
  } catch {
    return null;
  }
}

export function writeEncryptionId(id: string): void {
  window.sessionStorage.setItem(ENCRYPTION, id);
}
