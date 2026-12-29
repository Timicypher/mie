/**
 * Client-side session storage. The token itself is verified by the
 * server on every call; this file only stores it and reads its expiry
 * for display. Never trust the client-side expiry for access control.
 */

const SESSION_KEY = "mie-session";

/** Event fired on this window whenever the session changes. */
export const SESSION_EVENT = "mie-session-changed";

export interface ClientSession {
  token: string;
  wallet: string;
}

function decodePayload(token: string): { exp?: unknown; wallet?: unknown } | null {
  try {
    const payload = token.split(".")[0];
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(json) as { exp?: unknown; wallet?: unknown };
  } catch {
    return null;
  }
}

/** The stored session, or null when there is none or it expired. */
export function getSession(): ClientSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw) as ClientSession;
    if (!session.token || !session.wallet) return null;
    const data = decodePayload(session.token);
    if (!data || typeof data.exp !== "number" || data.exp < Date.now()) {
      return null;
    }
    if (data.wallet !== session.wallet) return null;
    return session;
  } catch {
    return null;
  }
}

export function saveSession(token: string, wallet: string): void {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ token, wallet }));
    window.dispatchEvent(new Event(SESSION_EVENT));
  } catch {
    // Storage unavailable, the session just does not persist.
  }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
    window.dispatchEvent(new Event(SESSION_EVENT));
  } catch {
    // Nothing to clear.
  }
}

/** Authorization header for API calls, empty when not signed in. */
export function authHeaders(): Record<string, string> {
  const session = getSession();
  return session ? { Authorization: `Bearer ${session.token}` } : {};
}
