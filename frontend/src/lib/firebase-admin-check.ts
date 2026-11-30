/**
 * Server-side admin verification for the Cloudinary signing route.
 *
 * The app has no Admin SDK/service account (Spark plan, no Cloud Functions),
 * so we use the public Firebase web API key to exchange the caller's ID token
 * for a verified uid, then read `admins/{uid}` through the Firestore REST API
 * with that same ID token. Firestore validates the token signature/expiry and
 * applies the `isOwner(uid)` rule, so a forged token or a caller claiming a
 * different uid cannot pass. No privileged credential is needed or returned.
 */

const TIMEOUT_MS = 5000;

export type AdminCheckResult = "admin" | "invalid-token" | "not-admin" | "upstream-error";

/** Parse `Authorization: Bearer <token>`; returns null when absent/malformed. */
export function bearerToken(header: string | null): string | null {
  if (!header) return null;
  const match = /^Bearer\s+(\S+)$/i.exec(header.trim());
  return match?.[1] ?? null;
}

async function fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
  return fetch(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
}

/**
 * Verify the caller's Firebase ID token and confirm they have an admins/{uid}
 * document. Fail closed: only an explicit 200 from the admin lookup succeeds.
 */
export async function checkFirebaseAdmin(
  idToken: string,
  firebaseApiKey: string,
  projectId: string,
): Promise<AdminCheckResult> {
  try {
    // 1. Authenticate: accounts:lookup validates the ID token and returns the
    //    authoritative uid (unknown or expired tokens yield a 4xx here).
    const lookup = await fetchWithTimeout(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      },
    );
    if (!lookup.ok) {
      return lookup.status >= 500 ? "upstream-error" : "invalid-token";
    }
    const lookupBody = await lookup.json().catch(() => null) as { users?: { localId?: string }[] } | null;
    const uid = lookupBody?.users?.[0]?.localId;
    if (!uid) return "invalid-token";

    // 2. Authorise: read admins/{uid} as the user. Firestore rules allow a user
    //    to read only their own admin record; a missing record means not admin.
    const adminDoc = await fetchWithTimeout(
      `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}` +
        `/databases/(default)/documents/admins/${encodeURIComponent(uid)}` +
        `?key=${encodeURIComponent(firebaseApiKey)}`,
      { headers: { Authorization: `Bearer ${idToken}` } },
    );
    if (adminDoc.ok) return "admin";
    if (adminDoc.status === 401 || adminDoc.status === 403 || adminDoc.status === 404) {
      return "not-admin";
    }
    return "upstream-error";
  } catch {
    return "upstream-error";
  }
}
