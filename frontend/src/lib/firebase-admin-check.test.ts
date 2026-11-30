import { afterEach, describe, expect, it, vi } from "vitest";
import { bearerToken, checkFirebaseAdmin } from "@/lib/firebase-admin-check";

const API_KEY = "web-api-key";
const PROJECT_ID = "deavastore";
const TOKEN = "valid-id-token";

function jsonResponse(status: number, body: unknown = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("bearerToken", () => {
  it("extracts a bearer token case-insensitively", () => {
    expect(bearerToken("Bearer abc.def.ghi")).toBe("abc.def.ghi");
    expect(bearerToken("  bearer abc  ")).toBe("abc");
  });

  it("rejects missing or malformed headers", () => {
    expect(bearerToken(null)).toBeNull();
    expect(bearerToken("")).toBeNull();
    expect(bearerToken("Basic abc")).toBeNull();
    expect(bearerToken("Bearer")).toBeNull();
    expect(bearerToken("Bearer abc def")).toBeNull();
  });
});

describe("checkFirebaseAdmin", () => {
  it("grants admin only after token verification and an admin document read", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(jsonResponse(200, { users: [{ localId: "admin-uid" }] }))
      .mockResolvedValueOnce(jsonResponse(200, { name: "admins/admin-uid" }));
    vi.stubGlobal("fetch", fetchMock);

    expect(await checkFirebaseAdmin(TOKEN, API_KEY, PROJECT_ID)).toBe("admin");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const adminUrl = String(fetchMock.mock.calls[1][0]);
    expect(adminUrl).toContain(`/projects/${PROJECT_ID}/`);
    expect(adminUrl).toContain("/documents/admins/admin-uid");
    expect(fetchMock.mock.calls[1][1].headers.Authorization).toBe(`Bearer ${TOKEN}`);
  });

  it("treats a missing admin document as not-admin", async () => {
    vi.stubGlobal("fetch", vi.fn()
      .mockResolvedValueOnce(jsonResponse(200, { users: [{ localId: "customer-uid" }] }))
      .mockResolvedValueOnce(jsonResponse(404)));

    expect(await checkFirebaseAdmin(TOKEN, API_KEY, PROJECT_ID)).toBe("not-admin");
  });

  it("rejects an invalid or expired ID token", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(jsonResponse(400, {
      error: { message: "INVALID_ID_TOKEN" },
    })));

    expect(await checkFirebaseAdmin(TOKEN, API_KEY, PROJECT_ID)).toBe("invalid-token");
  });

  it("fails closed when the identity provider is unreachable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValueOnce(new Error("network down")));

    expect(await checkFirebaseAdmin(TOKEN, API_KEY, PROJECT_ID)).toBe("upstream-error");
  });
});
